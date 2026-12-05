import { formatCurrency, formatMoneyShort, formatNumber } from './format';

test('formats numbers with the locale separators', () => {
  expect(formatNumber(1234.5, 'en', { maximumFractionDigits: 1 })).toBe('1,234.5');
  expect(formatNumber(1234.5, 'vi', { maximumFractionDigits: 1 })).toBe('1.234,5');
});

test.each([
  [842_000, 'vi', '842k đ'],
  [1_300_000, 'vi', '1,3tr đ'],
  [1_180_000, 'vi', '1,18tr đ'],
  [950, 'vi', '950 đ'],
  [842_000, 'en', '842k ₫'],
  [1_300_000, 'en', '1.3M ₫'],
  [-1_180_000, 'vi-VN', '-1,18tr đ'],
  [999_999, 'en', '1M ₫'],
])('formats %d VND compactly in %s', (value, locale, expected) => {
  expect(formatMoneyShort(value, locale)).toBe(expected);
});

test('formats currency with the digits the currency defines', () => {
  expect(formatCurrency(35725.5, 'en', 'VND')).toBe('₫35,726');
  expect(formatCurrency(35725.5, 'vi', 'VND')).toBe('35.726 ₫');
  expect(formatCurrency(12.345, 'en', 'USD')).toBe('$12.35');
});
