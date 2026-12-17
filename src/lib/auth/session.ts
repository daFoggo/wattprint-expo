import { clearLastNotificationResponse, dismissAllNotificationsAsync } from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { AppState, Platform } from 'react-native';
import { z } from 'zod';

import { env } from '@/env';
import { authService, fetchApiToken, REFRESH_TOKEN_KEY, secureStorage } from '@/lib/auth/client';
import { createTokenProvider } from '@/lib/auth/token';
import { NetworkError } from '@/lib/errors';
import { createApiClient } from '@/lib/http';
import { removeLegacyAuthKeys } from '@/lib/auth/legacy-storage';
import { createPushDevice, PUSH_DEVICE_TIMEOUT_MS } from '@/lib/push-device';
import { queryClient } from '@/lib/query-client';
import { useAuthStore } from '@/stores/auth-store';
import { useCopilotThreadStore } from '@/stores/copilot-thread-store';
import { usePushPromptStore } from '@/stores/push-prompt-store';
import { useSettledStore } from '@/stores/settled-actions-store';

const tokens = createTokenProvider({
  fetchToken: async () => {
    const token = await fetchApiToken();
    // The auth service rejected the session: confirm it and sign out, instead of sending
    // token-less requests that FastAPI answers with 401 forever.
    if (!token) void handleSessionExpired();
    return token;
  },
});

export const getAccessToken = () => tokens.getToken();

// The access token a sign-in just returned becomes the cached one, so the first API call does not
// rotate the refresh token again.
export function primeAccessToken(token: string): void {
  tokens.prime(token);
}

// Forget everything that belongs to the current user: the cached JWT, query cache, chat drafts and push state.
export function clearUserScope(): void {
  tokens.clear();
  queryClient.clear();
  usePushPromptStore.getState().reset();
  useCopilotThreadStore.getState().reset();
  useSettledStore.getState().clear();
  pushDevice.reset();
}

function clearAndroidTray(): Promise<void> {
  try {
    clearLastNotificationResponse();
  } catch {
    // Ignore native clearing failures so sign-out never blocks.
  }
  return dismissAllNotificationsAsync().catch(() => undefined);
}

// Local cleanup (including the auth store) runs before the remote Keycloak logout, so a slow or
// failing logout never keeps the user on screen or leaks the previous user's data; a failure still
// reaches the caller.
async function endSession(): Promise<void> {
  clearUserScope();
  useAuthStore.getState().setSignedOut();
  await authService.signOut();
}

// On Android, delete the push device registration while the access token is still valid (bounded by
// PUSH_DEVICE_TIMEOUT_MS, aborting any queued PUT, and revoking the local FCM token if the DELETE
// fails) and clear the tray before ending the session.
export function signOutAndClear(): Promise<void> {
  if (Platform.OS !== 'android') return endSession();
  return pushDevice.withoutRegistration(async () => {
    await clearAndroidTray();
    await endSession();
  });
}

export function beforeAccountDeletion<T>(deleteAccount: () => Promise<T>): Promise<T> {
  if (Platform.OS !== 'android') return deleteAccount();
  return pushDevice.withoutRegistration(
    deleteAccount,
    () => useAuthStore.getState().status === 'signedIn',
  );
}

let expiring = false;

// A failed refresh can leave the session unknown (for example offline). A token the API
// already rejected on retry needs no further refresh.
export async function handleSessionExpired(rejectedToken?: string): Promise<void> {
  if (expiring || (rejectedToken !== undefined && !tokens.isCurrent(rejectedToken))) return;
  expiring = true;
  try {
    if (rejectedToken === undefined && (await tokens.refresh())) return;
    if (Platform.OS === 'android') {
      await pushDevice.unregisterLocal();
      await clearAndroidTray();
    }
    await endSession().catch(() => undefined);
  } catch (error) {
    // Offline: keep the user signed in. Anything else (storage, contract) leaves no way to get a
    // token, so sign out locally instead of a "signed in" app where every request fails.
    if (!(error instanceof NetworkError)) {
      if (Platform.OS === 'android') {
        await pushDevice.unregisterLocal();
        await clearAndroidTray();
      }
      clearUserScope();
      useAuthStore.getState().setSignedOut();
      // Also forget the stored token, so the next launch does not start signed in with a dead token.
      try {
        await secureStorage.remove(REFRESH_TOKEN_KEY);
      } catch {
        // Best effort.
      }
    }
  } finally {
    expiring = false;
  }
}

let retryListenerAttached = false;

// Start-up: a stored refresh token means signed in, without asking the server (works offline; the
// first API call refreshes, and a rejected token then signs the user out). No token, or an
// unreadable store, means signed out.
export async function bootstrapAuth(): Promise<void> {
  const { status, setSignedIn, setSignedOut } = useAuthStore.getState();
  if (status !== 'unknown') return;
  void removeLegacyAuthKeys(secureStorage);
  if (Platform.OS === 'android') {
    // A signed-out phone never syncs, so a revoke that failed offline is retried here.
    void pushDevice.retryRevoke();
    if (!retryListenerAttached) {
      retryListenerAttached = true;
      AppState.addEventListener('change', (state) => {
        if (state === 'active') void pushDevice.retryRevoke();
      });
    }
  }
  const stored = await authService.hasStoredSession().catch(() => false);
  // A sign-in or sign-out that finished while the store was being read wins.
  if (useAuthStore.getState().status !== 'unknown') return;
  if (stored) setSignedIn();
  else setSignedOut();
}

export const apiClient = createApiClient({
  baseUrl: env.EXPO_PUBLIC_API_URL,
  getAccessToken: tokens.getToken,
  // A failure propagates: the client treats it as "unknown", only a null token ends the session.
  refreshAccessToken: () => tokens.refresh(),
  onSessionExpired: (rejectedToken) => void handleSessionExpired(rejectedToken),
});

const pushTokenKey = 'wattprint.fcm-token';
const pushRevokeKey = 'wattprint.fcm-revoke';

export const pushDevice = createPushDevice({
  storage: {
    get: () => SecureStore.getItemAsync(pushTokenKey),
    set: (token) => SecureStore.setItemAsync(pushTokenKey, token),
    remove: () => SecureStore.deleteItemAsync(pushTokenKey),
  },
  pending: {
    get: async () => (await SecureStore.getItemAsync(pushRevokeKey)) !== null,
    set: (value) =>
      value
        ? SecureStore.setItemAsync(pushRevokeKey, '1')
        : SecureStore.deleteItemAsync(pushRevokeKey),
  },
  put: (token, signal) =>
    apiClient.request('/notifications/devices', {
      method: 'PUT',
      body: { token, platform: 'android' },
      schema: z.undefined(),
      signal,
      timeoutMs: PUSH_DEVICE_TIMEOUT_MS,
    }),
  remove: (token, signal) =>
    apiClient.request('/notifications/devices', {
      method: 'DELETE',
      body: { token },
      schema: z.undefined(),
      signal,
      timeoutMs: PUSH_DEVICE_TIMEOUT_MS,
    }),
});
