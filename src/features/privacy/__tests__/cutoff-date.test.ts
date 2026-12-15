import { isValidCutoffDate } from '@/features/privacy/cutoff-date';

test('accepts a real date up to today in Vietnam', () => {
  // 18:00 UTC is already 15 December in Vietnam.
  const now = Date.parse('2026-12-14T18:00:00Z');
  expect(isValidCutoffDate('2026-12-15', now)).toBe(true);
  expect(isValidCutoffDate('2026-12-16', now)).toBe(false);
  expect(isValidCutoffDate('2026-02-30', now)).toBe(false);
  expect(isValidCutoffDate('15/12/2026', now)).toBe(false);
});
