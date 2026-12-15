import {
  getDevicePushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  unregisterForNotificationsAsync,
} from 'expo-notifications';

import {
  createPushDevice,
  preparePushPermission,
  shouldOfferPushPermission,
} from '@/lib/push-device';

let revokePending = false;
const pending = {
  get: async () => revokePending,
  set: async (value: boolean) => {
    revokePending = value;
  },
};

function device() {
  const operations: string[] = [];
  let saved: string | null = null;
  const push = createPushDevice({
    storage: {
      get: async () => saved,
      set: async (token) => {
        saved = token;
      },
      remove: async () => {
        saved = null;
      },
    },
    pending,
    put: async (token) => {
      operations.push(`put ${token}`);
    },
    remove: async (token) => {
      operations.push(`delete ${token}`);
    },
  });
  return { push, operations, getSaved: () => saved };
}

beforeEach(() => {
  jest.resetAllMocks();
  revokePending = false;
  jest.mocked(unregisterForNotificationsAsync).mockResolvedValue(undefined);
});

it('does not ask before a user action, and creates the channel before asking', async () => {
  const current = {
    status: 'undetermined',
    granted: false,
    canAskAgain: true,
    expires: 'never',
  } as Awaited<ReturnType<typeof getPermissionsAsync>>;
  jest.mocked(getPermissionsAsync).mockResolvedValue(current);
  jest.mocked(requestPermissionsAsync).mockImplementation(async () => {
    expect(setNotificationChannelAsync).toHaveBeenCalledWith('wattprint', expect.anything());
    return { ...current, granted: true };
  });

  expect(await preparePushPermission('Notifications', 33)).toBe('off');
  expect(requestPermissionsAsync).not.toHaveBeenCalled();
  expect(await preparePushPermission('Notifications', 33, true)).toBe('on');
});

it('reports a system-level block after Android stops allowing prompts', async () => {
  jest.mocked(getPermissionsAsync).mockResolvedValue({
    status: 'denied',
    granted: false,
    canAskAgain: false,
    expires: 'never',
  } as Awaited<ReturnType<typeof getPermissionsAsync>>);
  expect(await preparePushPermission('Notifications', 33, true)).toBe('blocked');
  expect(requestPermissionsAsync).not.toHaveBeenCalled();
});

it('can register below Android 13 without asking', async () => {
  jest.mocked(getPermissionsAsync).mockResolvedValue({
    status: 'granted',
    granted: true,
    canAskAgain: true,
    expires: 'never',
  } as Awaited<ReturnType<typeof getPermissionsAsync>>);
  expect(await preparePushPermission('Notifications', 32, true)).toBe('on');
  expect(requestPermissionsAsync).not.toHaveBeenCalled();
});

it('uploads only distinct tokens and deletes the latest token before ending the session', async () => {
  const { push, operations } = device();
  jest.mocked(getDevicePushTokenAsync).mockResolvedValue({ type: 'android', data: 'fcm-one' });
  await push.sync(() => true);
  await push.sync(() => true);
  await push.sync(() => true, { type: 'android', data: 'fcm-two' });
  await push.withoutRegistration(async () => {
    operations.push('session ended');
  });

  expect(operations).toEqual([
    'put fcm-one',
    'delete fcm-one',
    'put fcm-two',
    'delete fcm-two',
    'session ended',
  ]);
});

it('re-registers the same device token after reset for a subsequent account', async () => {
  const { push, operations } = device();
  await push.sync(() => true, { type: 'android', data: 'fcm-one' });
  push.reset();
  await push.sync(() => true, { type: 'android', data: 'fcm-one' });

  expect(operations).toEqual(['put fcm-one', 'put fcm-one']);
});

it('restores registration if the guarded action fails while the session stays active', async () => {
  const { push, operations, getSaved } = device();
  await push.sync(() => true, { type: 'android', data: 'fcm-one' });
  await expect(
    push.withoutRegistration(
      async () => {
        operations.push('delete account failed');
        throw new Error('home_has_members');
      },
      () => true,
    ),
  ).rejects.toThrow('home_has_members');

  expect(operations).toEqual([
    'put fcm-one',
    'delete fcm-one',
    'delete account failed',
    'put fcm-one',
  ]);
  expect(getSaved()).toBe('fcm-one');
});

it('serializes sign-out against enrollment already in progress', async () => {
  const { push, operations } = device();
  const upload = push.sync(() => true, { type: 'android', data: 'fcm' });
  const signOut = push.withoutRegistration(async () => {
    operations.push('session ended');
  });
  await Promise.all([upload, signOut]);
  expect(operations).toEqual(['session ended']);
});

it('suppresses the watch sheet for 30 days after postponing or once answered', () => {
  const day = 86_400_000;
  expect(shouldOfferPushPermission('off', undefined, day)).toBe(true);
  expect(shouldOfferPushPermission('off', day, 31 * day - 1)).toBe(false);
  expect(shouldOfferPushPermission('off', day, 31 * day)).toBe(true);
  expect(shouldOfferPushPermission('off', 'answered', 31 * day)).toBe(false);
  expect(shouldOfferPushPermission('blocked', undefined, day)).toBe(true);
  expect(shouldOfferPushPermission('on', undefined, day)).toBe(false);
});

it('revokes the local FCM token on offline sign-out and registers a fresh token on next sign-in', async () => {
  const operations: string[] = [];
  let saved: string | null = null;
  const push = createPushDevice({
    storage: {
      get: async () => saved,
      set: async (token) => {
        saved = token;
      },
      remove: async () => {
        saved = null;
      },
    },
    pending,
    put: async (token) => {
      operations.push(`put ${token}`);
    },
    remove: async (token) => {
      operations.push(`delete ${token}`);
      throw new Error('offline');
    },
  });

  await push.sync(() => true, { type: 'android', data: 'fcm-old' });
  await push.withoutRegistration(async () => {
    operations.push('session ended');
  });

  expect(unregisterForNotificationsAsync).toHaveBeenCalledTimes(1);
  expect(saved).toBeNull();

  jest.mocked(getDevicePushTokenAsync).mockResolvedValue({ type: 'android', data: 'fcm-fresh' });
  await push.sync(() => true);

  expect(operations).toEqual(['put fcm-old', 'delete fcm-old', 'session ended', 'put fcm-fresh']);
  expect(saved).toBe('fcm-fresh');
});

it('revokes the local FCM token on session expiry and registers a fresh token on next sign-in', async () => {
  const { push, operations, getSaved } = device();
  await push.sync(() => true, { type: 'android', data: 'fcm-expired' });

  await push.unregisterLocal();

  expect(unregisterForNotificationsAsync).toHaveBeenCalledTimes(1);
  expect(getSaved()).toBeNull();
  expect(operations).toEqual(['put fcm-expired']);

  jest.mocked(getDevicePushTokenAsync).mockResolvedValue({ type: 'android', data: 'fcm-next' });
  await push.sync(() => true);

  expect(operations).toEqual(['put fcm-expired', 'put fcm-next']);
  expect(getSaved()).toBe('fcm-next');
});

it('skips local revocation on expiry when no token is stored, but revokes when storage read fails', async () => {
  const { push } = device();
  await push.unregisterLocal();
  expect(unregisterForNotificationsAsync).not.toHaveBeenCalled();

  const broken = createPushDevice({
    storage: {
      get: async () => {
        throw new Error('keystore locked');
      },
      set: async () => undefined,
      remove: async () => undefined,
    },
    pending,
    put: async () => undefined,
    remove: async () => undefined,
  });
  await broken.unregisterLocal();
  expect(unregisterForNotificationsAsync).toHaveBeenCalledTimes(1);
});

it('aborts an in-flight PUT when withoutRegistration starts so sign-out does not wait for it', async () => {
  const operations: string[] = [];
  let saved: string | null = null;
  let putStarted!: () => void;
  const started = new Promise<void>((resolve) => {
    putStarted = resolve;
  });
  let capturedSignal: AbortSignal | undefined;

  const push = createPushDevice({
    storage: {
      get: async () => saved,
      set: async (token) => {
        saved = token;
      },
      remove: async () => {
        saved = null;
      },
    },
    pending,
    put: (token, signal) => {
      operations.push(`put ${token}`);
      capturedSignal = signal;
      putStarted();
      return new Promise((_, reject) => {
        signal?.addEventListener('abort', () => reject(new Error('aborted')));
      });
    },
    remove: async (token) => {
      operations.push(`delete ${token}`);
    },
  });

  const upload = push.sync(() => true, { type: 'android', data: 'fcm-slow' });
  await started;
  await push.withoutRegistration(async () => {
    operations.push('session ended');
  });
  await upload.catch(() => undefined);

  expect(capturedSignal?.aborted).toBe(true);
  expect(operations).toEqual(['put fcm-slow', 'delete fcm-slow', 'session ended']);
  expect(saved).toBeNull();
});

it('revokes locally when server DELETE fails and account deletion succeeds, but keeps token if deletion fails while signed in', async () => {
  let saved: string | null = null;
  const push = createPushDevice({
    storage: {
      get: async () => saved,
      set: async (token) => {
        saved = token;
      },
      remove: async () => {
        saved = null;
      },
    },
    pending,
    put: async () => undefined,
    remove: async () => {
      throw new Error('offline');
    },
  });

  await push.sync(() => true, { type: 'android', data: 'fcm-1' });
  await expect(
    push.withoutRegistration(
      async () => {
        throw new Error('home_has_members');
      },
      () => true,
    ),
  ).rejects.toThrow('home_has_members');
  expect(unregisterForNotificationsAsync).not.toHaveBeenCalled();
  expect(saved).toBe('fcm-1');

  await push.withoutRegistration(
    async () => 'deleted',
    () => true,
  );
  expect(unregisterForNotificationsAsync).toHaveBeenCalledTimes(1);
  expect(saved).toBeNull();
});

const never = () => new Promise<never>(() => undefined);

it('retries a revoke that failed offline until Firebase accepts it', async () => {
  const { push } = device();
  await push.sync(() => true, { type: 'android', data: 'fcm-one' });
  jest.mocked(unregisterForNotificationsAsync).mockRejectedValue(new Error('offline'));
  await push.unregisterLocal();
  expect(revokePending).toBe(true);

  await push.retryRevoke();
  expect(revokePending).toBe(true);

  jest.mocked(unregisterForNotificationsAsync).mockResolvedValue(undefined);
  await push.retryRevoke();
  await push.retryRevoke();
  expect(revokePending).toBe(false);
  expect(unregisterForNotificationsAsync).toHaveBeenCalledTimes(3);
});

it('finishes sign-out when the DELETE and the revoke never settle', async () => {
  jest.useFakeTimers();
  let saved: string | null = 'fcm-old';
  const push = createPushDevice({
    storage: {
      get: async () => saved,
      set: async (token) => {
        saved = token;
      },
      remove: async () => {
        saved = null;
      },
    },
    pending,
    put: never,
    remove: never,
  });
  jest.mocked(unregisterForNotificationsAsync).mockImplementation(never);
  const action = jest.fn(async () => undefined);
  const done = push.withoutRegistration(action);
  await jest.advanceTimersByTimeAsync(10_000);
  await done;
  expect(action).toHaveBeenCalled();
  expect(revokePending).toBe(true);
  jest.useRealTimers();
});

it('does not let a hung Firebase token request block sign-out', async () => {
  jest.useFakeTimers();
  const { push } = device();
  jest.mocked(getDevicePushTokenAsync).mockImplementation(never);
  const upload = push.sync(() => true).catch(() => undefined);
  await jest.advanceTimersByTimeAsync(0);
  const action = jest.fn(async () => undefined);
  const done = push.withoutRegistration(action);
  await jest.advanceTimersByTimeAsync(5_000);
  await Promise.all([upload, done]);
  expect(action).toHaveBeenCalled();
  jest.useRealTimers();
});

it('still revokes when the keystore cannot save the retry flag', async () => {
  const push = createPushDevice({
    storage: {
      get: async () => 'fcm-old',
      set: async () => undefined,
      remove: async () => undefined,
    },
    pending: {
      get: async () => false,
      set: async () => {
        throw new Error('keystore locked');
      },
    },
    put: async () => undefined,
    remove: async () => undefined,
  });
  await push.unregisterLocal();
  expect(unregisterForNotificationsAsync).toHaveBeenCalledTimes(1);
});

it('registers a fresh token instead of one handed in before a pending revoke', async () => {
  const { push, operations } = device();
  revokePending = true;
  jest.mocked(getDevicePushTokenAsync).mockResolvedValue({ type: 'android', data: 'fcm-new' });
  await push.sync(() => true, { type: 'android', data: 'fcm-dead' });
  expect(operations).toEqual(['put fcm-new']);
});
