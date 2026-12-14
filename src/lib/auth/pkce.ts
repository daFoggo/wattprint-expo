import * as Crypto from 'expo-crypto';

const CHARSET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

// S256 challenge of a verifier (RFC 7636 section 4.2), base64url without padding.
export async function challengeFor(verifier: string): Promise<string> {
  const data = Uint8Array.from(verifier, (char) => char.charCodeAt(0));
  const hash = new Uint8Array(await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, data));
  return btoa(String.fromCharCode(...hash))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

// shortcut: expo-crypto 58.0.9's digestStringAsync (an Expo Modules v2 `suspend fun`) never settles
// on Android, so AuthRequest's own PKCE setup hangs every browser sign-in. `digest` runs synchronously
// in native code. Drop this when an expo-crypto update makes PKCE.buildCodeAsync resolve again.
export async function pkcePair(size = 128) {
  const bytes = Crypto.getRandomValues(new Uint8Array(size));
  const codeVerifier = Array.from(bytes, (byte) => CHARSET[byte % CHARSET.length]).join('');
  return { codeVerifier, codeChallenge: await challengeFor(codeVerifier) };
}
