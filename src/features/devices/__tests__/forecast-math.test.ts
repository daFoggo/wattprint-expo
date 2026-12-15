import { forecastVersusUsual, forecastWeekTotals } from '@/lib/domain/device-forecast';
import {
  buildDeviceDailyBars,
  deviceMonthDays,
  forecastBand,
  forecastEvidenceDir,
  forecastTrackMax,
} from '@/features/devices/forecast-math';
import type {
  DeviceDay,
  DeviceForecastDay,
  DeviceForecastExplain,
  DeviceForecastFactor,
} from '@/features/devices/schemas';

const fDay = (
  date: string,
  kwh: number | null,
  kwhP10: number | null = null,
  kwhP90: number | null = null,
  amount: number | null = null,
): DeviceForecastDay => ({ date, kwh, kwhP10, kwhP90, amount });

describe('forecastTrackMax and forecastBand', () => {
  test('uses the maximum P90 or P50 across days', () => {
    const days = [fDay('2026-12-12', 2.0, 1.5, 3.0), fDay('2026-12-13', 4.5, null, null)];
    expect(forecastTrackMax(days)).toBe(4.5);
  });

  test('computes percent positions and returns null when kwh is null or max <= 0', () => {
    expect(forecastBand(fDay('2026-12-12', 2.5, 1.0, 4.0), 5.0)).toEqual({
      low: 20,
      high: 80,
      mid: 50,
    });
    expect(forecastBand(fDay('2026-12-12', null, null, null), 5.0)).toBeNull();
    expect(forecastBand(fDay('2026-12-12', 2.0, 1.0, 3.0), 0)).toBeNull();
  });
});

describe('forecastWeekTotals', () => {
  test('sums available forecast days and ignores nulls', () => {
    const days = [
      fDay('2026-12-12', 2.5, 2, 3, 7_500),
      fDay('2026-12-13', null, null, null, null),
      fDay('2026-12-14', 1.5, 1, 2, 4_500),
    ];
    expect(forecastWeekTotals(days)).toEqual({ kwh: 4, amount: 12_000 });
  });
});

describe('forecastVersusUsual', () => {
  const explain = (usualKwhDay: number, forecastKwhDay: number): DeviceForecastExplain => ({
    usualKwhDay,
    forecastKwhDay,
    explainable: true,
    factors: [],
    busiest: null,
  });

  test('classifies up, down, and within-5% same just like web', () => {
    expect(forecastVersusUsual(explain(10, 12))).toEqual({ dir: 'up', pct: 20 });
    expect(forecastVersusUsual(explain(10, 8.2))).toEqual({ dir: 'down', pct: 18 });
    expect(forecastVersusUsual(explain(10, 10.4))).toEqual({ dir: 'same', pct: 4 });
    expect(forecastVersusUsual(explain(0, 5))).toEqual({ dir: 'same', pct: 0 });
  });
});

describe('forecastEvidenceDir', () => {
  const factor = (overrides: Partial<DeviceForecastFactor>): DeviceForecastFactor => ({
    key: 'temperature',
    kwhDay: 1.0,
    now: 32,
    before: 29,
    ...overrides,
  });

  test('evidenceDir follows now vs before, or kwhDay sign when evidence is null', () => {
    expect(forecastEvidenceDir(factor({ now: 32, before: 29 }))).toBe('up');
    expect(forecastEvidenceDir(factor({ now: 24, before: 29 }))).toBe('down');
    expect(forecastEvidenceDir(factor({ now: null, before: null, kwhDay: -0.5 }))).toBe('down');
    expect(forecastEvidenceDir(factor({ now: null, before: null, kwhDay: 0.2 }))).toBe('up');
  });
});

describe('buildDeviceDailyBars', () => {
  test('keeps the entire latest calendar month and appends non-overlapping projected forecast days', () => {
    const actual: DeviceDay[] = Array.from({ length: 30 }, (_, i) => ({
      date: `2026-11-${String(i + 1).padStart(2, '0')}`,
      kwh: i + 1,
      peakW: 900,
      longestMin: 45,
    }));
    const forecastDays: DeviceForecastDay[] = [
      // Duplicate of last actual day should be skipped
      fDay('2026-11-30', 5.0),
      fDay('2026-12-01', 6.5),
      fDay('2026-12-02', null),
      fDay('2026-12-03', 7.2),
    ];
    const { bars, lastForecastDate } = buildDeviceDailyBars(actual, forecastDays);
    expect(lastForecastDate).toBe('2026-12-03');
    expect(bars).toHaveLength(32); // 30 actual + 2 non-null non-duplicate forecast
    expect(bars[0].key).toBe('2026-11-01');
    expect(bars[29]).toMatchObject({ key: '2026-11-30', current: true });
    expect(bars[30]).toMatchObject({ key: 'forecast-2026-12-01', value: 6.5, projected: true });
    expect(bars[31]).toMatchObject({ key: 'forecast-2026-12-03', value: 7.2, projected: true });
  });
});

test('includes zero readings and only the last reported calendar month', () => {
  expect(
    deviceMonthDays([
      { date: '2026-11-30', kwh: 4 },
      { date: '2026-12-01', kwh: 0 },
      { date: '2026-12-02', kwh: 1 },
    ]),
  ).toEqual([
    { date: '2026-12-01', kwh: 0 },
    { date: '2026-12-02', kwh: 1 },
  ]);
});
