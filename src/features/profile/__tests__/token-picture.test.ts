import { pictureFrom } from '@/features/profile/token-picture';

const jwt = (claims: object) => `h.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.s`;

it('reads an https picture claim', () => {
  const picture = 'https://lh3.googleusercontent.com/a/x?sz=96';
  expect(pictureFrom(jwt({ picture, name: 'Trần Đình' }))).toBe(picture);
});

it.each([
  ['no claim', jwt({})],
  ['plain http', jwt({ picture: 'http://x/a.png' })],
  ['not a JWT', 'opaque'],
  ['no token', null],
])('gives nothing for %s', (_, token) => {
  expect(pictureFrom(token)).toBeNull();
});
