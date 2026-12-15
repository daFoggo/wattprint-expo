import { DAY_MS, HOUR_MS, VN_OFFSET_MS, monthBefore, vnMidnight } from '@/lib/time';

test('defines standard hour, day and Vietnam UTC+7 offsets', () => {
  expect(HOUR_MS).toBe(3_600_000);
  expect(DAY_MS).toBe(86_400_000);
  expect(VN_OFFSET_MS).toBe(7 * 3_600_000);
});

test('computes Vietnam midnight for both date strings and timestamps', () => {
  const expected = Date.parse('2026-12-10T17:00:00Z');
  expect(vnMidnight('2026-12-11')).toBe(expected);
  expect(vnMidnight(expected)).toBe(expected);
  expect(vnMidnight(expected + HOUR_MS)).toBe(expected);
  expect(vnMidnight(expected - 1)).toBe(expected - DAY_MS);
});

test('returns the same date one month earlier, clamping to the end of shorter months', () => {
  expect(monthBefore('2026-11-15')).toBe('2026-10-15');
  expect(monthBefore('2026-01-10')).toBe('2025-12-10');
  expect(monthBefore('2026-03-31')).toBe('2026-02-28');
  expect(monthBefore('2024-03-31')).toBe('2024-02-29');
});
