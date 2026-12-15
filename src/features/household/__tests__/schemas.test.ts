import { inviteSchema } from '@/features/household/schemas';

test('reads the backend invite shape', () => {
  const raw = { code: 'K7Q4ZP1234', expires_at: '2026-12-15T00:00:00Z' };
  expect(inviteSchema.parse(raw)).toEqual({ code: raw.code, expiresAt: raw.expires_at });
});
