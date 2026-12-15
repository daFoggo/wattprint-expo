import { createHash as mockCreateHash } from 'node:crypto';

import { challengeFor, pkcePair } from '@/lib/auth/pkce';

// Node's SHA-256 stands in for the native digest; the app code only base64url-encodes its bytes.
jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digest: async (_algorithm: string, data: Uint8Array) =>
    Uint8Array.from(mockCreateHash('sha256').update(data).digest()).buffer,
  getRandomValues: (array: Uint8Array) => {
    array.forEach((_, i) => (array[i] = (i * 37) % 256));
    return array;
  },
}));

describe('pkce', () => {
  it('derives the S256 challenge of RFC 7636 appendix B', async () => {
    await expect(challengeFor('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).resolves.toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
    );
  });

  it('builds a 128-character unreserved verifier with its challenge', async () => {
    const { codeVerifier, codeChallenge } = await pkcePair();
    expect(codeVerifier).toMatch(/^[A-Za-z0-9]{128}$/);
    expect(codeChallenge).toBe(await challengeFor(codeVerifier));
  });
});
