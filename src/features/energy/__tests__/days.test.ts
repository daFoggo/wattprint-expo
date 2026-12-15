import { vnDayKey } from '@/lib/format';
import { monthBefore, vnMidnight } from '@/lib/time';
import {
  backgroundLoad,
  buildCycleComparison,
  buildDailySeries,
  buildDailyTrend,
  comparePeriods,
  dayLabel,
  periodDelta,
  standbyEstimates,
  usageCycleStart,
  usagePeriodSummary,
} from '@/features/energy/days';

const days = Array.from({ length: 16 }, (_, i) => ({
  date: `2026-11-${String(i + 1).padStart(2, '0')}`,
  value: i + 1,
}));

describe('comparePeriods', () => {
  test('pairs each of the newest runs with the run count runs earlier', () => {
    expect(comparePeriods(days, 7, 1)).toEqual([
      { first: '2026-11-10', last: '2026-11-16', current: 91, previous: 42 },
    ]);
    expect(comparePeriods(days, 1, 2)).toEqual([
      { first: '2026-11-15', last: '2026-11-15', current: 15, previous: 13 },
      { first: '2026-11-16', last: '2026-11-16', current: 16, previous: 14 },
    ]);
  });

  test('is null without enough days', () => {
    expect(comparePeriods(days, 7, 2)).toBeNull();
  });
});

describe('monthBefore', () => {
  test('steps back one month, across a year and onto a shorter month', () => {
    expect(monthBefore('2026-11-01')).toBe('2026-10-01');
    expect(monthBefore('2026-01-15')).toBe('2025-12-15');
    expect(monthBefore('2026-03-31')).toBe('2026-02-28');
  });
});

describe('Vietnam day helpers', () => {
  test('cuts days at 17:00 UTC (00:00 Asia/Ho_Chi_Minh)', () => {
    const atMidnight = Date.parse('2026-11-20T17:00:00Z');
    expect(vnMidnight(atMidnight + 3_600_000)).toBe(atMidnight);
    expect(vnMidnight('2026-11-21')).toBe(atMidnight);
  });

  test('formats day labels deterministically in UTC', () => {
    const label = dayLabel('2026-11-12', 'en-US', { month: 'short', day: 'numeric' });
    expect(label).toContain('Nov');
    expect(label).toContain('12');
  });
});

describe('backgroundLoad', () => {
  test('returns the median of the last 7 whole days lowest draw', () => {
    const now = Date.parse('2026-11-10T05:00:00Z'); // 2026-11-10 12:00 VN
    const baseline = [
      { date: '2026-11-02', watts: 999 }, // outside last 7
      { date: '2026-11-03', watts: 120 },
      { date: '2026-11-04', watts: 180 },
      { date: '2026-11-05', watts: 110 },
      { date: '2026-11-06', watts: 140 },
      { date: '2026-11-07', watts: 160 },
      { date: '2026-11-08', watts: 150 },
      { date: '2026-11-09', watts: 130 },
      { date: '2026-11-10', watts: 50 }, // today, excluded
    ];
    expect(backgroundLoad(baseline, now)).toBe(140);
  });

  test('returns null with fewer than 7 whole days', () => {
    const now = Date.parse('2026-11-10T05:00:00Z');
    const baseline = Array.from({ length: 6 }, (_, i) => ({
      date: `2026-11-0${i + 3}`,
      watts: 120,
    }));
    expect(backgroundLoad(baseline, now)).toBeNull();
  });
});

describe('buildDailySeries', () => {
  test('fills missing days after first reading with 0 and extracts positive baseline watts', () => {
    const now = Date.parse('2026-11-04T05:00:00Z'); // 2026-11-04 VN
    const points = [
      { ts: '2026-10-31T17:00:00Z', energyWh: 10_000, minW: 120 }, // 2026-11-01
      { ts: '2026-11-02T17:00:00Z', energyWh: 15_000, minW: 0 }, // 2026-11-03 (gap minW=0)
      { ts: '2026-11-03T17:00:00Z', energyWh: 4_000, minW: 140 }, // 2026-11-04
    ];
    const result = buildDailySeries(points, now, false, null);
    expect(result.days).toEqual([
      { date: '2026-11-01', value: 10 },
      { date: '2026-11-02', value: 0 },
      { date: '2026-11-03', value: 15 },
      { date: '2026-11-04', value: 4 },
    ]);
    expect(result.baseline).toEqual([
      { date: '2026-11-01', watts: 120 },
      { date: '2026-11-04', watts: 140 },
    ]);
  });

  test('for daily accounts clears baseline and uses overview today kWh', () => {
    const now = Date.parse('2026-11-02T05:00:00Z'); // 2026-11-02 VN
    const points = [{ ts: '2026-10-31T17:00:00Z', energyWh: 12_000, minW: 110 }];
    const result = buildDailySeries(points, now, true, 5.5);
    expect(result.baseline).toEqual([]);
    expect(result.days).toEqual([
      { date: '2026-11-01', value: 12 },
      { date: '2026-11-02', value: 5.5 },
    ]);
  });
});

describe('buildCycleComparison', () => {
  test('computes running totals against monthBefore and change over whole days only', () => {
    const cycleDays = [
      { date: '2026-10-01', value: 10 },
      { date: '2026-10-02', value: 10 },
      { date: '2026-10-03', value: 20 },
      { date: '2026-11-01', value: 12 },
      { date: '2026-11-02', value: 18 },
      { date: '2026-11-03', value: 5 }, // today still running
    ];
    const result = buildCycleComparison(cycleDays, '2026-11-01');
    expect(result).toEqual({
      dates: ['2026-11-01', '2026-11-02', '2026-11-03'],
      current: [12, 30, 35],
      previous: [10, 20, 40],
      // Whole days: day 1 + day 2 -> 30 vs 20 => +50%
      changeRatio: 0.5,
    });
  });

  test('returns null changeRatio on day 1 of a cycle', () => {
    const result = buildCycleComparison([{ date: '2026-11-01', value: 4 }], '2026-11-01');
    expect(result?.changeRatio).toBeNull();
  });
});

describe('buildDailyTrend', () => {
  test('computes last 30 whole days and previous 30-day total', () => {
    const manyDays = Array.from({ length: 65 }, (_, i) => ({
      date: vnDayKey(vnMidnight('2026-09-01') + i * 86_400_000),
      value: i < 34 ? 10 : 20,
    }));
    const trend = buildDailyTrend(manyDays);
    expect(trend).not.toBeNull();
    expect(trend!.days).toHaveLength(30);
    expect(trend!.total).toBe(600);
    expect(trend!.previousTotal).toBe(300);
    expect(trend!.rollingAverage[0]).toBeCloseTo(80 / 7);
    expect(trend!.rollingAverage.at(-1)).toBe(20);
    expect(buildDailyTrend(manyDays.slice(0, 37))).toBeNull();
    expect(buildDailyTrend(manyDays.slice(0, 38))?.days).toHaveLength(30);
  });
});

test('standby estimates scale a constant load to 30 days and a year', () => {
  expect(standbyEstimates(100, 2000)).toEqual({
    yearKwh: 876,
    thirtyDayCost: 144_000,
    yearCost: 1_752_000,
  });
  expect(standbyEstimates(100, null)).toEqual({
    yearKwh: 876,
    thirtyDayCost: null,
    yearCost: null,
  });
});

test('a period delta needs a positive previous period', () => {
  expect(periodDelta(12, 10)).toBeCloseTo(0.2);
  expect(periodDelta(12, 0)).toBeNull();
  expect(periodDelta(12, null)).toBeNull();
});

test('a usage period summary averages the runs and compares their totals', () => {
  const pair = (current: number, previous: number) => ({
    first: '2026-11-01',
    last: '2026-11-01',
    current,
    previous,
  });
  const summary = usagePeriodSummary([pair(6, 4), pair(2, 4)]);
  expect(summary.average).toBe(4);
  expect(summary.delta).toBe(0);
});

test('the usage cycle starts with the bill, or on the first of the Vietnam month without one', () => {
  const now = Date.parse('2026-11-30T18:00:00Z');
  expect(usageCycleStart(now, { periodStart: '2026-11-12' })).toBe('2026-11-12');
  expect(usageCycleStart(now, null)).toBe('2026-12-01');
});
