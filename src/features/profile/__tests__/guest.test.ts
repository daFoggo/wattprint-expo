import { isGuestEmail } from '@/features/profile/guest';

test.each([
  ['abc@guest.wattprint.local', true],
  ['abc@wattprint.local', false],
  ['abc@guest.wattprint.local.evil.com', false],
  [null, false],
  [undefined, false],
])('isGuestEmail(%s) is %s', (email, expected) => {
  expect(isGuestEmail(email)).toBe(expected);
});
