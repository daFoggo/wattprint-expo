import {
  AndroidImportance,
  getDevicePushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  unregisterForNotificationsAsync,
  type DevicePushToken,
} from 'expo-notifications';
import { z } from 'zod';

import { DAY_MS } from '@/lib/time';

const CHANNEL = 'wattprint';
const DEFER_MS = 30 * DAY_MS;
export const PUSH_DEVICE_TIMEOUT_MS = 5_000;
const fcmToken = z.string().trim().min(1).max(4096);
export type PushPermission = 'on' | 'off' | 'blocked';

export async function preparePushPermission(
  channelName: string,
  androidVersion: number,
  request = false,
): Promise<PushPermission> {
  await setNotificationChannelAsync(CHANNEL, {
    name: channelName,
    importance: AndroidImportance.HIGH,
  });
  let permission = await getPermissionsAsync();
  if (androidVersion >= 33 && request && !permission.granted && permission.canAskAgain) {
    permission = await requestPermissionsAsync();
  }
  if (permission.granted) return 'on';
  return androidVersion < 33 || !permission.canAskAgain ? 'blocked' : 'off';
}

export function shouldOfferPushPermission(
  permission: PushPermission,
  postponedAt: number | 'answered' | undefined,
  now = Date.now(),
) {
  if (permission === 'on' || postponedAt === 'answered') return false;
  return typeof postponedAt !== 'number' || now - postponedAt >= DEFER_MS;
}

// Firebase calls and the token refresh behind an API call have no deadline of ours.
function within<T>(promise: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('push timeout')), PUSH_DEVICE_TIMEOUT_MS);
    promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

type DeviceOptions = {
  // Persisted: the server may still hold a token that Firebase has not revoked yet.
  pending: { get: () => Promise<boolean>; set: (value: boolean) => Promise<void> };
  storage: {
    get: () => Promise<string | null>;
    set: (token: string) => Promise<void>;
    remove: () => Promise<void>;
  };
  put: (token: string, signal?: AbortSignal) => Promise<unknown>;
  remove: (token: string, signal?: AbortSignal) => Promise<unknown>;
};

export function createPushDevice({ storage, pending, put, remove }: DeviceOptions) {
  let queue = Promise.resolve();
  let registered: string | undefined;
  let suspended = 0;
  let syncAbort: AbortController | undefined;

  function enqueue<T>(task: () => Promise<T>) {
    const result = queue.then(task);
    queue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  async function revoke() {
    try {
      // Marked first, so a failure or a killed app is retried by retryRevoke.
      await pending.set(true).catch(() => undefined);
      await within(unregisterForNotificationsAsync());
      await pending.set(false);
    } catch {
      // Best effort: sign-out and session expiry must still finish if Firebase fails.
    }
  }

  async function revokeIfPending() {
    if (!(await pending.get().catch(() => false))) return false;
    await revoke();
    return true;
  }

  function retryRevoke() {
    return enqueue(revokeIfPending);
  }

  async function dropLocalToken() {
    await revoke();
    try {
      await storage.remove();
    } catch {
      // Best effort.
    }
    registered = undefined;
  }

  async function sync(active: () => boolean, changedToken?: DevicePushToken) {
    if (!active()) return;
    await enqueue(async () => {
      if (suspended || !active()) return;
      const revoked = await revokeIfPending();
      if (suspended || !active()) return;
      // A token handed in before the revoke is dead by now: ask Firebase for a new one.
      const nativeToken =
        (revoked ? undefined : changedToken) ?? (await within(getDevicePushTokenAsync()));
      if (suspended || !active() || nativeToken.type !== 'android') return;
      const token = fcmToken.parse(nativeToken.data);
      if (registered === token) return;
      const controller = new AbortController();
      syncAbort = controller;
      try {
        const previous = await storage.get();
        if (previous && previous !== token) {
          await within(remove(previous, controller.signal));
          registered = undefined;
        }
        if (suspended || !active() || controller.signal.aborted) return;
        // Keep the token even if the PUT times out after the server has applied it.
        await storage.set(token);
        await within(put(token, controller.signal));
        registered = token;
        // The PUT moved this token to the current account, so nothing is left to revoke.
        await pending.set(false);
      } finally {
        if (syncAbort === controller) syncAbort = undefined;
      }
    });
  }

  async function withoutRegistration<T>(action: () => Promise<T>, restore?: () => boolean) {
    suspended += 1;
    syncAbort?.abort();
    return enqueue(async () => {
      try {
        let removed: string | undefined;
        let serverRemoveFailed = false;
        try {
          const token = await storage.get();
          if (token) {
            await within(remove(token));
            removed = token;
            await storage.remove();
          }
        } catch {
          serverRemoveFailed = true;
        } finally {
          registered = undefined;
        }
        if (serverRemoveFailed && !restore) {
          await dropLocalToken();
        }
        try {
          const result = await action();
          if (serverRemoveFailed && restore) {
            await dropLocalToken();
          }
          return result;
        } catch (error) {
          if (removed && restore?.()) {
            await storage
              .set(removed)
              .then(() => put(removed))
              .catch(() => undefined);
          } else if (serverRemoveFailed && !restore?.()) {
            await dropLocalToken();
          }
          throw error;
        }
      } finally {
        suspended -= 1;
      }
    });
  }

  async function unregisterLocal() {
    suspended += 1;
    syncAbort?.abort();
    return enqueue(async () => {
      try {
        let hasToken = true;
        try {
          hasToken = Boolean(await storage.get());
        } catch {
          // If SecureStore cannot be read, revoke locally to be safe.
        }
        if (hasToken) await dropLocalToken();
        else registered = undefined;
      } finally {
        suspended -= 1;
      }
    });
  }

  function reset() {
    registered = undefined;
  }

  return { sync, withoutRegistration, unregisterLocal, retryRevoke, reset };
}
