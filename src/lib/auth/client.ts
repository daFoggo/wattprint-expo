import Constants from 'expo-constants';
import { AuthRequest, makeRedirectUri, Prompt, type AuthRequestConfig } from 'expo-auth-session';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';

import { env } from '@/env';
import { i18n } from '@/i18n';
import {
  createAuthService,
  oidcEndpoints,
  type AccountAction,
  type ActionCode,
  type AuthProvider,
  type AuthStorage,
} from '@/lib/auth/service';
import { pkcePair } from '@/lib/auth/pkce';

// Only does something on web; native completes the session through the redirect URL.
WebBrowser.maybeCompleteAuthSession();

// The refresh token is the only secret that is stored, in SecureStore under one key (the
// `wattprint` prefix). The access token stays in memory (`createTokenProvider`) and never lands here.
export const REFRESH_TOKEN_KEY = 'wattprint.refresh-token';

// Public client of the `wattprint` realm (keycloak/realm in wattprint-fastapi): PKCE, no secret.
export const KEYCLOAK_CLIENT_ID = 'wattprint-mobile';

export const secureStorage: AuthStorage = {
  get: (key) => SecureStore.getItemAsync(key),
  set: (key, value) => SecureStore.setItemAsync(key, value),
  remove: (key) => SecureStore.deleteItemAsync(key),
};

const issuer = env.EXPO_PUBLIC_KEYCLOAK_URL;

// This build's scheme (app.config.ts: wattprint, wattprint-dev, wattprint-preview), each registered in the realm
// client as `<scheme>://auth`. Without one, Keycloak would refuse every sign-in: say so at start.
const scheme = Constants.expoConfig?.scheme;
if (typeof scheme !== 'string') throw new Error('app.config.ts sets no URL scheme');
export const redirectUri = makeRedirectUri({ scheme, path: 'auth' });

// Every browser step of the `wattprint-mobile` client. The PKCE pair is set up front (see pkce.ts),
// so AuthRequest finds a verifier and skips its own setup.
async function newRequest(config: Pick<AuthRequestConfig, 'extraParams' | 'prompt'>) {
  const request = new AuthRequest({
    clientId: KEYCLOAK_CLIENT_ID,
    redirectUri,
    scopes: ['openid', 'profile', 'email'],
    usePKCE: true,
    ...config,
  });
  return Object.assign(request, await pkcePair());
}

async function promptLogin(provider?: AuthProvider, loginHint?: string) {
  const request = await newRequest({
    extraParams: {
      // The hint skips Keycloak's page; without it the user gets email sign-in, register and reset.
      ...(provider && { kc_idp_hint: provider }),
      ...(loginHint && { login_hint: loginHint }),
      ui_locales: i18n.language,
    },
    // Without it Keycloak's browser SSO cookie would sign the previous user straight back in.
    prompt: Prompt.Login,
  });
  // iOS only: a private session shows no consent alert; Google keeps cookies to reuse Safari's Google sign-in.
  const result = await request.promptAsync(oidcEndpoints(issuer), {
    preferEphemeralSession: !provider,
  });
  if (result.type === 'error') {
    // The user cancelled on Keycloak's or Google's page.
    if (result.error?.code === 'access_denied') return null;
    throw new Error(result.error?.description ?? result.error?.message ?? 'Sign-in failed');
  }
  // cancel, dismiss, locked: the user backed out.
  if (result.type !== 'success' || !request.codeVerifier) return null;
  return { code: result.params.code, codeVerifier: request.codeVerifier, redirectUri };
}

// Keycloak's account actions (kc_action). No `prompt=login`: the browser's SSO session is the point, and
// `runAction` compares `sub` so a browser that holds someone else's session cannot swap ours.
async function promptAction(action: AccountAction): Promise<ActionCode | null> {
  const request = await newRequest({
    extraParams: { kc_action: action, ui_locales: i18n.language },
  });
  const result = await request.promptAsync(oidcEndpoints(issuer));
  if (result.type !== 'success' || !request.codeVerifier) return null;
  return {
    code: result.params.code,
    codeVerifier: request.codeVerifier,
    redirectUri,
    status: result.params.kc_action_status ?? null,
  };
}

// Fresh browser sign-in for step-up checks (forces a new `auth_time`, no `kc_action`).
async function promptReauth(): Promise<ActionCode | null> {
  const request = await newRequest({
    prompt: Prompt.Login,
    extraParams: { max_age: '0', ui_locales: i18n.language },
  });
  const result = await request.promptAsync(oidcEndpoints(issuer));
  if (result.type === 'error') {
    if (result.error?.code === 'access_denied') return null;
    throw new Error(
      result.error?.description ?? result.error?.message ?? 'Re-authentication failed',
    );
  }
  if (result.type !== 'success' || !request.codeVerifier) return null;
  return {
    code: result.params.code,
    codeVerifier: request.codeVerifier,
    redirectUri,
    status: null,
  };
}

export const authService = createAuthService({
  apiUrl: env.EXPO_PUBLIC_API_URL,
  issuer,
  clientId: KEYCLOAK_CLIENT_ID,
  storage: secureStorage,
  storageKey: REFRESH_TOKEN_KEY,
  prompt: promptLogin,
  promptAction,
  promptReauth,
});

// A fresh access token for the API. null: no session (nothing stored, or Keycloak rejected the
// refresh token), so the user is signed out. A failure that proves nothing (network, 5xx) is a
// NetworkError and must not sign the user out.
export const fetchApiToken = authService.refreshAccessToken;
