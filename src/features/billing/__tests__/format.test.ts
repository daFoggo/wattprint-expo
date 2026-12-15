import { formatBarMonth, formatCycleMonth, formatCycleRange } from '@/features/billing/format';

test('formats billing cycle and bar labels from the local start date', () => {
  expect(formatCycleMonth('2026-03-15')).toBe('3/2026');
  expect(formatCycleMonth('unknown')).toBe('unknown');
  expect(formatBarMonth('2026-03-15', 'vi-VN')).toBe('T3');
  expect(formatBarMonth('2026-03-15', 'en')).toBe('3');
});

test('formats the bill range using the Vietnam date at both endpoints', () => {
  expect(formatCycleRange('2026-03-15T18:00:00Z', '2026-04-14T18:00:00Z', 'vi')).toBe(
    '16/3 – 15/4',
  );
});
