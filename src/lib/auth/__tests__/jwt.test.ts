import { decodeJwtPayload } from '@/lib/auth/jwt';

const makeToken = (payload: unknown) => {
  const encoded = btoa(JSON.stringify(payload))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `hdr.${encoded}.sig`;
};

test('decodes base64url JWT payloads', () => {
  expect(decodeJwtPayload(makeToken({ sub: 'u1', exp: 1234 }))).toEqual({ sub: 'u1', exp: 1234 });
});

test.each([null, undefined, '', 'not-a-jwt', 'a.!!!.c', makeToken('string'), makeToken([1])])(
  'returns null for malformed or non-object token %p',
  (token) => {
    expect(decodeJwtPayload(token)).toBeNull();
  },
);
