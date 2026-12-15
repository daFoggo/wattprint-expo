import {
  VN_TIMEZONE,
  formatCurrency,
  formatMoneyShort,
  formatNumber,
  formatSignedCurrency,
  formatSignedPercent,
  formatVnDayLabel,
  formatVnTime,
  vnDayKey,
} from '@/lib/format';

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

describe('Asia/Ho_Chi_Minh date helpers', () => {
  it('cuts day keys at Vietnam midnight (17:00 UTC) for strings, timestamps and Dates', () => {
    expect(VN_TIMEZONE).toBe('Asia/Ho_Chi_Minh');
    expect(vnDayKey('2026-12-11T16:59:59Z')).toBe('2026-12-11');
    expect(vnDayKey('2026-12-11T17:00:00Z')).toBe('2026-12-12');
    expect(vnDayKey('2026-12-11T00:30:00+07:00')).toBe('2026-12-11');
    expect(vnDayKey('2026-12-11')).toBe('2026-12-11');
    expect(vnDayKey(Date.UTC(2026, 11, 11, 17, 0, 0))).toBe('2026-12-12');
    expect(vnDayKey(new Date('2026-12-11T16:59:59Z'))).toBe('2026-12-11');
  });

  it('formats day keys and instants as Asia/Ho_Chi_Minh labels', () => {
    expect(formatVnDayLabel('2026-12-11', 'vi')).toBe('11/12');
    expect(formatVnDayLabel('2026-12-11', 'en')).toBe('12/11');
    expect(formatVnDayLabel('2026-12-11T17:00:00Z', 'vi')).toBe('12/12');
    expect(formatVnDayLabel('2026-12-11T16:59:59Z', 'vi')).toBe('11/12');
    expect(formatVnDayLabel('2026-12-11', 'en', { weekday: 'short' })).toBe('Fri');
    expect(
      formatVnDayLabel('2026-12-11', 'vi', { day: 'numeric', month: 'numeric', year: 'numeric' }),
    ).toBe('11/12/2026');
  });

  it('formats signed percents without ever outputting −0% or +0%', () => {
    expect(formatSignedPercent(0.06, 'en')).toBe('+6%');
    expect(formatSignedPercent(-0.04, 'en')).toBe('−4%');
    expect(formatSignedPercent(0, 'en')).toBe('0%');
    expect(formatSignedPercent(-0, 'en')).toBe('0%');
    expect(formatSignedPercent(-0.001, 'en')).toBe('0%');
    expect(formatSignedPercent(0.001, 'vi')).toBe('0%');
  });

  it('formats signed currency and Vietnam HH:mm times', () => {
    expect(formatSignedCurrency(15_000, 'en')).toBe('+₫15,000');
    expect(formatSignedCurrency(-15_000, 'en')).toBe('−₫15,000');
    expect(formatSignedCurrency(0, 'en')).toBe('₫0');
    expect(formatVnTime(Date.parse('2026-12-11T02:05:00Z'), 'en')).toBe('09:05');
  });
});
