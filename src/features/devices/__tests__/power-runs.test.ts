import { formatVnTime } from '@/lib/format';
import {
  buildPowerChartData,
  cycleDurationMinutes,
  sortCyclesNewestFirst,
} from '@/features/devices/power-runs';
import type { DeviceCycle, PowerStep } from '@/features/devices/schemas';

const baseMs = Date.parse('2026-12-10T00:00:00+07:00');
const minMs = 60_000;

describe('buildPowerChartData', () => {
  test('builds series and primary run bands for steps overlapping cycles', () => {
    const power: PowerStep[] = [
      { ts: baseMs, watts: 0 },
      { ts: baseMs + 5 * minMs, watts: 900 },
      { ts: baseMs + 10 * minMs, watts: 1100 },
      { ts: baseMs + 15 * minMs, watts: 0 },
      { ts: baseMs + 20 * minMs, watts: 850 },
      { ts: baseMs + 25 * minMs, watts: 800 },
    ];
    const cycles: DeviceCycle[] = [
      { start: baseMs + 5 * minMs, end: baseMs + 12 * minMs, kwh: 0.15 },
      { start: baseMs + 20 * minMs, end: null, kwh: 0.12 },
    ];

    const result = buildPowerChartData(power, cycles);
    expect(result.series).toEqual([0, 900, 1100, 0, 850, 800]);
    expect(result.maxWatts).toBe(1100);
    expect(result.bandPoints).toEqual([
      null,
      { low: 0, high: 1100 },
      { low: 0, high: 1100 },
      null,
      { low: 0, high: 1100 },
      { low: 0, high: 1100 },
    ]);
  });

  test('returns empty arrays for empty power input', () => {
    expect(buildPowerChartData([], [])).toEqual({
      series: [],
      bandPoints: [],
      maxWatts: 0,
      xLabelIndices: [],
    });
  });
});

describe('cycleDurationMinutes', () => {
  test('computes rounded minutes with a 1-minute floor for finished and active cycles', () => {
    expect(
      cycleDurationMinutes({ start: baseMs, end: baseMs + 45 * minMs, kwh: 0.7 }, baseMs),
    ).toBe(45);
    expect(cycleDurationMinutes({ start: baseMs, end: baseMs + 10_000, kwh: 0.01 }, baseMs)).toBe(
      1,
    );
    expect(cycleDurationMinutes({ start: baseMs, end: null, kwh: 0.3 }, baseMs + 90 * minMs)).toBe(
      90,
    );
  });
});

describe('sortCyclesNewestFirst', () => {
  test('orders newest cycles first without mutating the input array', () => {
    const c1: DeviceCycle = { start: baseMs, end: baseMs + 10 * minMs, kwh: 0.1 };
    const c2: DeviceCycle = { start: baseMs + 60 * minMs, end: null, kwh: 0.2 };
    const input = [c1, c2];
    expect(sortCyclesNewestFirst(input)).toEqual([c2, c1]);
    const finishesLater = { ...c1, end: c2.start + 1000 };
    expect(sortCyclesNewestFirst([c2, finishesLater])).toEqual([finishesLater, c2]);
    expect(input[0]).toBe(c1);
  });
});

describe('formatVnTime', () => {
  test('formats epoch ms in Asia/Ho_Chi_Minh regardless of host timezone', () => {
    // 2026-12-10T01:30:00Z is 08:30 in Asia/Ho_Chi_Minh (UTC+7)
    expect(formatVnTime(Date.parse('2026-12-10T01:30:00Z'), 'en')).toBe('08:30');
  });
});
