import {
  clearLastNotificationResponse,
  dismissAllNotificationsAsync,
  getDevicePushTokenAsync,
  unregisterForNotificationsAsync,
} from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { z } from 'zod';

import { authService, fetchApiToken, secureStorage } from '@/lib/auth/client';
import { NetworkError } from '@/lib/errors';
import { removeLegacyAuthKeys } from '@/lib/auth/legacy-storage';
import { queryClient } from '@/lib/query-client';
import { useAuthStore } from '@/stores/auth-store';
import { usePushPromptStore } from '@/stores/push-prompt-store';
import {
  selectCopilotActiveId,
  selectCopilotDraft,
  useCopilotThreadStore,
} from '@/stores/copilot-thread-store';
import {
  apiClient,
  beforeAccountDeletion,
  bootstrapAuth,
  clearUserScope,
  handleSessionExpired,
  primeAccessToken,
  pushDevice,
  signOutAndClear,
} from '@/lib/auth/session';

jest.mock('@/lib/auth/client', () => ({
  authService: { signOut: jest.fn(), hasStoredSession: jest.fn() },
  secureStorage: { marker: 'secure-storage', remove: jest.fn() },
  REFRESH_TOKEN_KEY: 'wattprint.refresh-token',
  fetchApiToken: jest.fn(),
}));

const signOut = authService.signOut as unknown as jest.Mock;
jest.mock('@/lib/auth/legacy-storage', () => ({ removeLegacyAuthKeys: jest.fn() }));

const removeStored = secureStorage.remove as unknown as jest.Mock;
const hasStoredSession = authService.hasStoredSession as unknown as jest.Mock;
const mockFetchApiToken = fetchApiToken as unknown as jest.Mock;
// handleSessionExpired refreshes through the token provider, which calls fetchApiToken.
const refresh = mockFetchApiToken;

function jwt(secondsFromNow: number): string {
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${b64({ alg: 'HS256' })}.${b64({ exp: Math.floor(Date.now() / 1000) + secondsFromNow })}.sig`;
}

const ok = (body: unknown, status = 200) =>
  Promise.resolve({ status, ok: status < 400, text: () => Promise.resolve(JSON.stringify(body)) });

describe('signOutAndClear', () => {
  beforeEach(() => {
    signOut.mockReset().mockResolvedValue(undefined);
    useAuthStore.setState({ status: 'signedIn', user: null });
    jest.spyOn(queryClient, 'clear').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('signs out, drops the cached token and clears the query cache', async () => {
    mockFetchApiToken.mockReset().mockResolvedValue(jwt(900));
    await apiClient.request('/me', { schema: z.object({}), auth: true }).catch(() => undefined);
    const calls = mockFetchApiToken.mock.calls.length;

    await signOutAndClear();
    await apiClient.request('/me', { schema: z.object({}), auth: true }).catch(() => undefined);

    expect(signOut).toHaveBeenCalledTimes(1);
    expect(queryClient.clear).toHaveBeenCalledTimes(1);
    expect(mockFetchApiToken.mock.calls.length).toBe(calls + 1);
  });

  it('signs out locally at once, before the remote call finishes', async () => {
    signOut.mockReturnValue(new Promise(() => undefined));
    void signOutAndClear();
    expect(useAuthStore.getState().status).toBe('signedOut');
  });

  it('still clears local state when the remote sign-out fails', async () => {
    signOut.mockRejectedValue(new Error('offline'));
    await expect(signOutAndClear()).rejects.toThrow('offline');
    expect(queryClient.clear).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().status).toBe('signedOut');
  });
});

describe('handleSessionExpired', () => {
  beforeEach(() => {
    signOut.mockReset().mockResolvedValue(undefined);
    refresh.mockReset();
    removeStored.mockReset().mockResolvedValue(undefined);
    useAuthStore.setState({ status: 'signedIn', user: null });
    jest.spyOn(queryClient, 'clear').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('signs out when the refresh finds no session (null)', async () => {
    refresh.mockResolvedValue(null);
    await handleSessionExpired();
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().status).toBe('signedOut');
  });

  it('keeps the user signed in when the refresh works', async () => {
    refresh.mockResolvedValue(jwt(900));
    await handleSessionExpired();
    expect(signOut).not.toHaveBeenCalled();
    expect(useAuthStore.getState().status).toBe('signedIn');
  });

  it('keeps the user signed in on a network failure', async () => {
    refresh.mockRejectedValue(new NetworkError('offline'));
    await handleSessionExpired();
    expect(signOut).not.toHaveBeenCalled();
    expect(useAuthStore.getState().status).toBe('signedIn');
  });

  it('signs out locally, without a server call, on an unexpected error (storage, contract)', async () => {
    refresh.mockRejectedValue(new Error('keystore unreadable'));
    await handleSessionExpired();
    expect(signOut).not.toHaveBeenCalled();
    expect(queryClient.clear).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState()).toMatchObject({ status: 'signedOut', user: null });
    expect(removeStored).toHaveBeenCalledWith('wattprint.refresh-token');
  });

  it('still signs out locally when the stored token cannot be removed', async () => {
    refresh.mockRejectedValue(new Error('keystore unreadable'));
    removeStored.mockRejectedValue(new Error('keystore locked'));
    await expect(handleSessionExpired()).resolves.toBeUndefined();
    expect(useAuthStore.getState().status).toBe('signedOut');
  });

  it('does not remove the stored token on a network failure', async () => {
    refresh.mockRejectedValue(new NetworkError('offline'));
    await handleSessionExpired();
    expect(removeStored).not.toHaveBeenCalled();
  });

  it('does not loop: a null refresh asks the server once, then signs out once', async () => {
    refresh.mockResolvedValue(null);
    await handleSessionExpired();
    await new Promise((resolve) => setImmediate(resolve));
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('caches the refreshed token, so the next request does not rotate again', async () => {
    const fresh = jwt(900);
    refresh.mockResolvedValue(fresh);
    await handleSessionExpired();
    expect(refresh).toHaveBeenCalledTimes(1);

    const fetchMock = jest.fn(() => ok({ id: 'u1' }));
    global.fetch = fetchMock as unknown as typeof fetch;
    await apiClient.request('/me', { schema: z.object({ id: z.string() }) });

    expect(refresh).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      { headers: Record<string, string> },
    ];
    expect(init.headers.Authorization).toBe(`Bearer ${fresh}`);
  });
});

describe('clearUserScope', () => {
  it('forgets the Wappi thread and draft of the previous user', () => {
    useCopilotThreadStore.getState().setActive('home-1', 'thread-a');
    useCopilotThreadStore.getState().setDraft('home-1', 'thread-a', 'private question');

    clearUserScope();

    expect(selectCopilotActiveId('home-1')(useCopilotThreadStore.getState())).toBeNull();
    expect(selectCopilotDraft('home-1', 'thread-a')(useCopilotThreadStore.getState())).toBe('');
  });
});

describe('primeAccessToken', () => {
  it('lets the first request use the sign-in token without fetching another', async () => {
    clearUserScope();
    refresh.mockReset();
    const token = jwt(900);
    const fetchMock = jest.fn(() => ok({ id: 'u1' }));
    global.fetch = fetchMock as unknown as typeof fetch;

    primeAccessToken(token);
    await apiClient.request('/me', { schema: z.object({ id: z.string() }) });

    expect(refresh).not.toHaveBeenCalled();
    const [, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      { headers: Record<string, string> },
    ];
    expect(init.headers.Authorization).toBe(`Bearer ${token}`);
  });
});

describe('bootstrapAuth', () => {
  beforeEach(() => {
    hasStoredSession.mockReset();
    refresh.mockReset();
    (removeLegacyAuthKeys as jest.Mock).mockClear();
    useAuthStore.setState({ status: 'unknown', user: null });
  });

  it('removes the legacy keys once at start', async () => {
    hasStoredSession.mockResolvedValue(false);
    await bootstrapAuth();
    await bootstrapAuth();
    expect(removeLegacyAuthKeys).toHaveBeenCalledTimes(1);
    expect(removeLegacyAuthKeys).toHaveBeenCalledWith(secureStorage);
  });

  it('is signed in when a refresh token is stored, without calling the server', async () => {
    hasStoredSession.mockResolvedValue(true);
    await bootstrapAuth();
    expect(useAuthStore.getState().status).toBe('signedIn');
    expect(refresh).not.toHaveBeenCalled();
  });

  it('is signed out when nothing is stored', async () => {
    hasStoredSession.mockResolvedValue(false);
    await bootstrapAuth();
    expect(useAuthStore.getState().status).toBe('signedOut');
  });

  it('is signed out when the store cannot be read', async () => {
    hasStoredSession.mockRejectedValue(new Error('keystore'));
    await bootstrapAuth();
    expect(useAuthStore.getState().status).toBe('signedOut');
  });

  it('does not overwrite a status that was set while it was reading', async () => {
    hasStoredSession.mockImplementation(async () => {
      useAuthStore.getState().setSignedOut();
      return true;
    });
    await bootstrapAuth();
    expect(useAuthStore.getState().status).toBe('signedOut');
  });
});

describe('apiClient', () => {
  const schema = z.object({ id: z.string() });
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    mockFetchApiToken.mockReset();
    refresh.mockReset();
    signOut.mockReset().mockResolvedValue(undefined);
    global.fetch = fetchMock as unknown as typeof fetch;
    jest.spyOn(queryClient, 'clear').mockImplementation(() => undefined);
    return signOutAndClear();
  });
  afterEach(() => jest.restoreAllMocks());

  it('sends the JWT as a Bearer token', async () => {
    const token = jwt(900);
    mockFetchApiToken.mockResolvedValue(token);
    fetchMock.mockReturnValue(ok({ id: 'u1' }));

    await expect(apiClient.request('/me', { schema })).resolves.toEqual({ id: 'u1' });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers.Authorization).toBe(`Bearer ${token}`);
  });

  it('refreshes the JWT once on 401 and retries with the new one', async () => {
    const stale = jwt(900);
    const fresh = jwt(1800);
    mockFetchApiToken.mockResolvedValueOnce(stale).mockResolvedValueOnce(fresh);
    fetchMock
      .mockReturnValueOnce(ok({ detail: 'Invalid or expired token' }, 401))
      .mockReturnValueOnce(ok({ id: 'u1' }));

    await expect(apiClient.request('/me', { schema })).resolves.toEqual({ id: 'u1' });

    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe(`Bearer ${fresh}`);
  });

  it('ends the session when FastAPI rejects the refreshed token', async () => {
    useAuthStore.getState().setSignedIn();
    signOut.mockClear();
    mockFetchApiToken
      .mockResolvedValueOnce(jwt(900))
      .mockResolvedValueOnce(jwt(1800))
      .mockResolvedValue(jwt(3600));
    fetchMock.mockReturnValue(ok({ detail: 'Rejected' }, 401));

    await expect(apiClient.request('/me', { schema })).rejects.toMatchObject({ status: 401 });
    await new Promise((resolve) => setImmediate(resolve));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(mockFetchApiToken).toHaveBeenCalledTimes(2);
    expect(useAuthStore.getState().status).toBe('signedOut');
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('does not sign out when the refresh fails because the network is down', async () => {
    mockFetchApiToken
      .mockResolvedValueOnce(jwt(900))
      .mockRejectedValueOnce(new NetworkError('offline'));
    refresh.mockRejectedValue(new NetworkError('offline'));
    fetchMock.mockReturnValue(ok({ detail: 'Invalid or expired token' }, 401));
    signOut.mockClear();

    await expect(apiClient.request('/me', { schema })).rejects.toMatchObject({ status: 401 });
    await new Promise((resolve) => setImmediate(resolve));

    expect(signOut).not.toHaveBeenCalled();
    // The token for the request, then one refresh that failed: no second refresh with the same
    // stored refresh token (the spent-token replay would revoke the session).
    expect(mockFetchApiToken).toHaveBeenCalledTimes(2);
  });
});

describe('user scope', () => {
  const schema = z.object({ id: z.string() });
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    mockFetchApiToken.mockReset();
    refresh.mockReset();
    signOut.mockReset().mockResolvedValue(undefined);
    global.fetch = fetchMock as unknown as typeof fetch;
    jest.spyOn(queryClient, 'clear').mockImplementation(() => undefined);
    clearUserScope();
    (queryClient.clear as jest.Mock).mockClear();
  });
  afterEach(() => jest.restoreAllMocks());

  it('clears the token and the query cache before the remote sign-out finishes', async () => {
    let finish!: () => void;
    signOut.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));

    const pending = signOutAndClear();
    expect(queryClient.clear).toHaveBeenCalledTimes(1);

    finish();
    await pending;
  });

  it('clearUserScope drops the cached token and the query cache', async () => {
    mockFetchApiToken.mockResolvedValue(jwt(900));
    fetchMock.mockImplementation(() => ok({ id: 'u1' }));
    await apiClient.request('/me', { schema });
    const fetched = mockFetchApiToken.mock.calls.length;

    clearUserScope();
    await apiClient.request('/me', { schema });

    expect(queryClient.clear).toHaveBeenCalledTimes(1);
    expect(mockFetchApiToken.mock.calls.length).toBe(fetched + 1);
  });

  it('signs the user out when the refresh finds no session while fetching a token', async () => {
    mockFetchApiToken.mockResolvedValue(null);
    refresh.mockResolvedValue(null);
    fetchMock.mockImplementation(() => ok({ detail: 'Not authenticated' }, 401));

    await expect(apiClient.request('/me', { schema })).rejects.toMatchObject({ status: 401 });
    await new Promise((resolve) => setImmediate(resolve));

    expect(signOut).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().status).toBe('signedOut');
  });

  it('signs out once and does not loop when a guest refresh returns null on 401', async () => {
    useAuthStore.setState({
      status: 'signedIn',
      user: {
        id: 'g1',
        email: 'g1@guest.wattprint.local',
        fullName: null,
        isActive: true,
        roles: [],
      },
    });
    mockFetchApiToken.mockResolvedValueOnce(jwt(900)).mockResolvedValue(null);
    fetchMock.mockImplementation(() => ok({ detail: 'Invalid or expired token' }, 401));

    await expect(apiClient.request('/homes/current', { schema })).rejects.toMatchObject({
      status: 401,
    });
    await new Promise((resolve) => setImmediate(resolve));

    expect(signOut).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().status).toBe('signedOut');
  });
});

describe('android push device lifecycle (N4)', () => {
  const originalOs = Platform.OS;
  const fetchMock = jest.fn();

  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    fetchMock.mockReset();
    mockFetchApiToken.mockReset().mockResolvedValue(jwt(900));
    signOut.mockReset().mockResolvedValue(undefined);
    jest.mocked(clearLastNotificationResponse).mockClear();
    jest.mocked(dismissAllNotificationsAsync).mockClear().mockResolvedValue(undefined);
    jest.mocked(getDevicePushTokenAsync).mockReset();
    jest.mocked(unregisterForNotificationsAsync).mockReset().mockResolvedValue(undefined);
    global.fetch = fetchMock as unknown as typeof fetch;
    useAuthStore.setState({ status: 'signedIn', user: null });
    jest.spyOn(queryClient, 'clear').mockImplementation(() => undefined);
    clearUserScope();
    (queryClient.clear as jest.Mock).mockClear();
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOs, configurable: true });
    jest.restoreAllMocks();
  });

  const TOKEN_KEY = 'wattprint.fcm-token';

  it('unregisters the FCM device token before clearing tokens on sign-out', async () => {
    const events: string[] = [];
    let storedToken: string | null = 'fcm-device-token';
    jest
      .spyOn(SecureStore, 'getItemAsync')
      .mockImplementation(async (k) => (k === TOKEN_KEY ? storedToken : null));
    jest.spyOn(SecureStore, 'deleteItemAsync').mockImplementation(async (k) => {
      if (k !== TOKEN_KEY) return;
      events.push('remove-stored-token');
      storedToken = null;
    });
    fetchMock.mockImplementation(
      (url: string, init: { method?: string; headers?: Record<string, string>; body?: string }) => {
        events.push(
          `${init.method} ${url.replace(/^.*\/api\/v1/, '')} auth=${Boolean(init.headers?.Authorization)} body=${init.body}`,
        );
        return Promise.resolve({ status: 204, ok: true, text: () => Promise.resolve('') });
      },
    );
    signOut.mockImplementation(async () => {
      events.push('auth-sign-out');
    });

    await signOutAndClear();

    expect(events).toEqual([
      'DELETE /notifications/devices auth=true body={"token":"fcm-device-token"}',
      'remove-stored-token',
      'auth-sign-out',
    ]);
    expect(clearLastNotificationResponse).toHaveBeenCalledTimes(1);
    expect(dismissAllNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().status).toBe('signedOut');
  });

  it('revokes the local FCM token if unregistering fails offline and registers a fresh token on next sign-in', async () => {
    let storedToken: string | null = 'fcm-device-token';
    jest
      .spyOn(SecureStore, 'getItemAsync')
      .mockImplementation(async (k) => (k === TOKEN_KEY ? storedToken : null));
    jest.spyOn(SecureStore, 'setItemAsync').mockImplementation(async (k, value) => {
      if (k === TOKEN_KEY) storedToken = value;
    });
    const deleteStored = jest
      .spyOn(SecureStore, 'deleteItemAsync')
      .mockImplementation(async (k) => {
        if (k !== TOKEN_KEY) return;
        storedToken = null;
      });
    fetchMock.mockRejectedValueOnce(new TypeError('offline'));

    await signOutAndClear();

    expect(unregisterForNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(deleteStored).toHaveBeenCalledWith('wattprint.fcm-token');
    expect(storedToken).toBeNull();
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().status).toBe('signedOut');

    useAuthStore.setState({ status: 'signedIn', user: null });
    jest.mocked(getDevicePushTokenAsync).mockResolvedValue({ type: 'android', data: 'fcm-fresh' });
    fetchMock.mockResolvedValueOnce({ status: 204, ok: true, text: () => Promise.resolve('') });

    await pushDevice.sync(() => true);

    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringContaining('/notifications/devices'),
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ token: 'fcm-fresh', platform: 'android' }),
      }),
    );
    expect(storedToken).toBe('fcm-fresh');
  });

  it('revokes the local FCM token when handleSessionExpired ends the session and registers a fresh token on next sign-in', async () => {
    let storedToken: string | null = 'fcm-expired-token';
    jest
      .spyOn(SecureStore, 'getItemAsync')
      .mockImplementation(async (k) => (k === TOKEN_KEY ? storedToken : null));
    jest.spyOn(SecureStore, 'setItemAsync').mockImplementation(async (k, value) => {
      if (k === TOKEN_KEY) storedToken = value;
    });
    const deleteStored = jest
      .spyOn(SecureStore, 'deleteItemAsync')
      .mockImplementation(async (k) => {
        if (k !== TOKEN_KEY) return;
        storedToken = null;
      });
    refresh.mockResolvedValueOnce(null);

    await handleSessionExpired();

    expect(unregisterForNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(deleteStored).toHaveBeenCalledWith('wattprint.fcm-token');
    expect(storedToken).toBeNull();
    expect(clearLastNotificationResponse).toHaveBeenCalledTimes(1);
    expect(dismissAllNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().status).toBe('signedOut');

    useAuthStore.setState({ status: 'signedIn', user: null });
    mockFetchApiToken.mockResolvedValue(jwt(900));
    jest.mocked(getDevicePushTokenAsync).mockResolvedValue({ type: 'android', data: 'fcm-next' });
    fetchMock.mockResolvedValueOnce({ status: 204, ok: true, text: () => Promise.resolve('') });

    await pushDevice.sync(() => true);

    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringContaining('/notifications/devices'),
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ token: 'fcm-next', platform: 'android' }),
      }),
    );
    expect(storedToken).toBe('fcm-next');
  });

  it('revokes the local FCM token and clears the tray when handleSessionExpired hits an unexpected error', async () => {
    let storedToken: string | null = 'fcm-broken-store';
    jest
      .spyOn(SecureStore, 'getItemAsync')
      .mockImplementation(async (k) => (k === TOKEN_KEY ? storedToken : null));
    jest.spyOn(SecureStore, 'deleteItemAsync').mockImplementation(async (k) => {
      if (k !== TOKEN_KEY) return;
      storedToken = null;
    });
    refresh.mockRejectedValueOnce(new Error('keystore unreadable'));

    await handleSessionExpired();

    expect(unregisterForNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(storedToken).toBeNull();
    expect(clearLastNotificationResponse).toHaveBeenCalledTimes(1);
    expect(dismissAllNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().status).toBe('signedOut');
  });

  it('bounds DELETE /notifications/devices at 5 s during sign-out and falls back to local revocation', async () => {
    jest.useFakeTimers();
    try {
      let storedToken: string | null = 'fcm-hanging-delete';
      jest
        .spyOn(SecureStore, 'getItemAsync')
        .mockImplementation(async (k) => (k === TOKEN_KEY ? storedToken : null));
      jest.spyOn(SecureStore, 'deleteItemAsync').mockImplementation(async (k) => {
        if (k !== TOKEN_KEY) return;
        storedToken = null;
      });
      fetchMock.mockImplementation(
        (_url: string, init: { signal?: AbortSignal }) =>
          new Promise((_, reject) => {
            init.signal?.addEventListener('abort', () =>
              reject(new DOMException('The operation was aborted.', 'AbortError')),
            );
          }),
      );

      let settled = false;
      const pending = signOutAndClear().then(() => {
        settled = true;
      });

      await jest.advanceTimersByTimeAsync(4999);
      expect(settled).toBe(false);

      await jest.advanceTimersByTimeAsync(1);
      await pending;

      expect(settled).toBe(true);
      expect(unregisterForNotificationsAsync).toHaveBeenCalledTimes(1);
      expect(storedToken).toBeNull();
      expect(useAuthStore.getState().status).toBe('signedOut');
    } finally {
      jest.useRealTimers();
    }
  });

  it('aborts a queued in-flight PUT immediately when signOutAndClear starts', async () => {
    let storedToken: string | null = null;
    jest
      .spyOn(SecureStore, 'getItemAsync')
      .mockImplementation(async (k) => (k === TOKEN_KEY ? storedToken : null));
    jest.spyOn(SecureStore, 'setItemAsync').mockImplementation(async (k, value) => {
      if (k === TOKEN_KEY) storedToken = value;
    });
    jest.spyOn(SecureStore, 'deleteItemAsync').mockImplementation(async (k) => {
      if (k !== TOKEN_KEY) return;
      storedToken = null;
    });

    let putStarted!: () => void;
    const started = new Promise<void>((resolve) => {
      putStarted = resolve;
    });
    let putAborted = false;

    fetchMock
      .mockImplementationOnce((_url: string, init: { signal?: AbortSignal }) => {
        putStarted();
        return new Promise((_, reject) => {
          init.signal?.addEventListener('abort', () => {
            putAborted = true;
            reject(new DOMException('The operation was aborted.', 'AbortError'));
          });
        });
      })
      .mockResolvedValueOnce({ status: 204, ok: true, text: () => Promise.resolve('') });

    const upload = pushDevice.sync(() => true, { type: 'android', data: 'fcm-queued' });
    await started;

    await signOutAndClear();
    await upload.catch(() => undefined);

    expect(putAborted).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][1]).toMatchObject({
      method: 'DELETE',
      body: JSON.stringify({ token: 'fcm-queued' }),
    });
    expect(storedToken).toBeNull();
    expect(useAuthStore.getState().status).toBe('signedOut');
  });

  it('unregisters before account deletion and restores the token if deletion fails', async () => {
    const events: string[] = [];
    let storedToken: string | null = 'fcm-device-token';
    jest
      .spyOn(SecureStore, 'getItemAsync')
      .mockImplementation(async (k) => (k === TOKEN_KEY ? storedToken : null));
    jest.spyOn(SecureStore, 'setItemAsync').mockImplementation(async (k, value) => {
      if (k === TOKEN_KEY) storedToken = value;
    });
    jest.spyOn(SecureStore, 'deleteItemAsync').mockImplementation(async (k) => {
      if (k !== TOKEN_KEY) return;
      storedToken = null;
    });
    fetchMock.mockImplementation((url: string, init: { method?: string }) => {
      events.push(`${init.method} ${url.replace(/^.*\/api\/v1/, '')}`);
      return Promise.resolve({ status: 204, ok: true, text: () => Promise.resolve('') });
    });

    await expect(
      beforeAccountDeletion(async () => {
        events.push('DELETE /users/me failed');
        throw new Error('home_has_members');
      }),
    ).rejects.toThrow('home_has_members');

    expect(events).toEqual([
      'DELETE /notifications/devices',
      'DELETE /users/me failed',
      'PUT /notifications/devices',
    ]);
    expect(storedToken).toBe('fcm-device-token');
  });

  it('clearUserScope resets push prompt state and allows re-registering the same token', async () => {
    let storedToken: string | null = null;
    jest
      .spyOn(SecureStore, 'getItemAsync')
      .mockImplementation(async (k) => (k === TOKEN_KEY ? storedToken : null));
    jest.spyOn(SecureStore, 'setItemAsync').mockImplementation(async (k, value) => {
      if (k === TOKEN_KEY) storedToken = value;
    });
    fetchMock.mockImplementation(() =>
      Promise.resolve({ status: 204, ok: true, text: () => Promise.resolve('') }),
    );
    usePushPromptStore.getState().request();

    await pushDevice.sync(() => true, { type: 'android', data: 'fcm-same' });
    clearUserScope();
    expect(usePushPromptStore.getState().pending).toBe(false);

    await pushDevice.sync(() => true, { type: 'android', data: 'fcm-same' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
