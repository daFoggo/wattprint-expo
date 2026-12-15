import { emailInputSchema } from '@/lib/validation';

test('accepts and trims valid emails up to 320 characters', () => {
  expect(emailInputSchema.safeParse('  an@example.com  ')).toEqual({
    success: true,
    data: 'an@example.com',
  });
  expect(emailInputSchema.safeParse(`${'a'.repeat(308)}@example.com`).success).toBe(true);
});

test('rejects invalid emails and emails longer than 320 characters', () => {
  expect(emailInputSchema.safeParse('not-an-email').success).toBe(false);
  expect(emailInputSchema.safeParse(`${'a'.repeat(310)}@example.com`).success).toBe(false);
});
