import { AuthRequest } from 'expo-auth-session';
import * as SecureStore from 'expo-secure-store';

import { i18n } from '@/i18n';
import {
  authService,
  fetchApiToken,
  redirectUri,
  REFRESH_TOKEN_KEY,
  secureStorage,
} from '@/lib/auth/client';

jest.mock('expo-web-browser', () => ({ maybeCompleteAuthSession: jest.fn() }));
jest.mock('expo-auth-session', () => ({
  AuthRequest: jest.fn(),
  makeRedirectUri: ({ scheme, path }: { scheme: string; path: string }) => `${scheme}://${path}`,
  Prompt: { Login: 'login' },
}));
jest.mock('@/lib/auth/pkce', () => ({
  pkcePair: async () => ({ codeVerifier: 'pkce-verifier', codeChallenge: 'pkce-challenge' }),
}));
jest.mock('expo-constants', () => ({ expoConfig: { scheme: 'wattprint-dev' } }));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

const getItem = SecureStore.getItemAsync as jest.Mock;
const setItem = SecureStore.setItemAsync as jest.Mock;
const deleteItem = SecureStore.deleteItemAsync as jest.Mock;

describe('auth client', () => {
  beforeEach(() => jest.clearAllMocks());

  it('uses one SecureStore key under the wattprint prefix', () => {
    expect(REFRESH_TOKEN_KEY).toBe('wattprint.refresh-token');
    // SecureStore only accepts letters, digits, ".", "-" and "_" in keys.
    expect(REFRESH_TOKEN_KEY).toMatch(/^[A-Za-z0-9._-]+$/);
  });

  it("returns sign-in to this build's own scheme", () => {
    expect(redirectUri).toBe('wattprint-dev://auth');
  });

  it('backs the storage with SecureStore', async () => {
    getItem.mockResolvedValue('r1');
    await expect(secureStorage.get('k')).resolves.toBe('r1');
    await secureStorage.set('k', 'v');
    await secureStorage.remove('k');
    expect(getItem).toHaveBeenCalledWith('k');
    expect(setItem).toHaveBeenCalledWith('k', 'v');
    expect(deleteItem).toHaveBeenCalledWith('k');
  });

  it.each([
    ['google', { kc_idp_hint: 'google', ui_locales: 'vi' }],
    [undefined, { ui_locales: 'vi' }],
  ] as const)(
    'sends the app language, and the IdP hint only for Google (%s)',
    async (provider, extra) => {
      await i18n.changeLanguage('vi');
      jest.mocked(AuthRequest).mockImplementation(function () {
        return { promptAsync: async () => ({ type: 'cancel' }) } as never;
      });
      await expect(authService.signIn(provider)).resolves.toBeNull();
      expect(jest.mocked(AuthRequest).mock.calls[0]![0].extraParams).toEqual(extra);
    },
  );

  it('forwards login_hint to Keycloak when provided for email sign-in', async () => {
    await i18n.changeLanguage('vi');
    jest.mocked(AuthRequest).mockImplementation(function () {
      return { promptAsync: async () => ({ type: 'cancel' }) } as never;
    });
    await expect(authService.signIn(undefined, 'an@example.com')).resolves.toBeNull();
    expect(jest.mocked(AuthRequest).mock.calls[0]![0].extraParams).toEqual({
      login_hint: 'an@example.com',
      ui_locales: 'vi',
    });
  });

  const promptWith = (result: object) => {
    const promptAsync = jest.fn().mockResolvedValue(result);
    jest.mocked(AuthRequest).mockImplementation(function () {
      return { promptAsync } as never;
    });
    return promptAsync;
  };

  it('treats access_denied (the user cancelled at Keycloak or Google) as backing out', async () => {
    promptWith({
      type: 'error',
      params: { error: 'access_denied' },
      error: { code: 'access_denied' },
    });
    await expect(authService.signIn()).resolves.toBeNull();
  });

  it('throws on a state mismatch even when the redirect claims access_denied', async () => {
    promptWith({
      type: 'error',
      params: { error: 'access_denied' },
      error: { code: 'state_mismatch', message: 'bad state' },
    });
    await expect(authService.signIn()).rejects.toThrow('bad state');
  });

  it('still throws on any other authorization error', async () => {
    promptWith({ type: 'error', params: { error: 'server_error' }, error: { message: 'boom' } });
    await expect(authService.signIn()).rejects.toThrow('boom');
  });

  it.each([
    [undefined, true],
    ['google', false],
  ] as const)(
    'asks for a private iOS session only for email sign-in (%s)',
    async (provider, ephemeral) => {
      const promptAsync = promptWith({ type: 'cancel' });
      await authService.signIn(provider);
      expect(promptAsync.mock.calls[0][1]).toEqual({ preferEphemeralSession: ephemeral });
    },
  );

  it('starts an account action with kc_action, the app language and no forced login', async () => {
    await i18n.changeLanguage('vi');
    getItem.mockResolvedValue('stored-refresh');
    const promptAsync = promptWith({
      type: 'success',
      params: { code: 'c', kc_action_status: 'cancelled' },
    });
    jest.mocked(AuthRequest).mockImplementation(function () {
      return { promptAsync, codeVerifier: 'v' } as never;
    });
    await expect(authService.runAction('CONFIGURE_TOTP')).resolves.toEqual({
      status: 'cancelled',
    });
    const options = jest.mocked(AuthRequest).mock.calls[0]![0];
    expect(options.extraParams).toEqual({ kc_action: 'CONFIGURE_TOTP', ui_locales: 'vi' });
    expect(options.prompt).toBeUndefined();
  });

  it('reauthenticates with prompt=login, max_age=0, the app language, and no kc_action', async () => {
    await i18n.changeLanguage('vi');
    getItem.mockResolvedValue('stored-refresh');
    promptWith({ type: 'cancel' });

    await expect(authService.reauthenticate()).resolves.toEqual({ status: 'cancelled' });

    const options = jest.mocked(AuthRequest).mock.calls[0]![0];
    expect(options.prompt).toBe('login');
    expect(options.extraParams).toEqual({ max_age: '0', ui_locales: 'vi' });
  });

  it.each([
    ['sign-in', () => authService.signIn()],
    ['account action', () => authService.runAction('CONFIGURE_TOTP')],
    ['reauthentication', () => authService.reauthenticate()],
  ] as const)(
    'sets the PKCE pair before the browser opens, so AuthRequest skips its own setup (%s)',
    async (_flow, run) => {
      getItem.mockResolvedValue('stored-refresh');
      const seen: object[] = [];
      jest.mocked(AuthRequest).mockImplementation(function (this: object) {
        const request = {
          promptAsync: async () => {
            seen.push({ ...request });
            return { type: 'cancel' };
          },
        };
        return request as never;
      });
      await run();
      expect(seen[0]).toMatchObject({
        codeVerifier: 'pkce-verifier',
        codeChallenge: 'pkce-challenge',
      });
    },
  );

  it('exports fetchApiToken as the service refresh (null without a stored session)', async () => {
    expect(fetchApiToken).toBe(authService.refreshAccessToken);
    getItem.mockResolvedValue(null);
    await expect(fetchApiToken()).resolves.toBeNull();
    expect(getItem).toHaveBeenCalledWith(REFRESH_TOKEN_KEY);
  });
});
