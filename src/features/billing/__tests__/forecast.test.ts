import {
  forecastVersusUsual as versusUsual,
  forecastWeekTotals as weekTotals,
} from '@/lib/domain/device-forecast';
import {
  bandPosition,
  buildForecastChart,
  cycleForecast,
  changeSentence,
  cycleDay,
  forecastConfidence,
  pastBillsSummary,
  percentChange,
  remainingToNextTier,
  sortDeviceForecasts,
} from '@/features/billing/forecast';
import type { DeviceForecast } from '@/features/billing/device-forecast-schemas';
import type { BillForecast, PastBill, RunningBill } from '@/features/billing/schemas';

const tiers = [
  { index: 1, fromKwh: 0, toKwh: 50, price: 1984, kwh: 50, amount: 99_200 },
  { index: 2, fromKwh: 50, toKwh: 100, price: 2050, kwh: 50, amount: 102_500 },
  { index: 3, fromKwh: 100, toKwh: 200, price: 2380, kwh: 100, amount: 238_000 },
  { index: 4, fromKwh: 200, toKwh: 300, price: 2998, kwh: 48, amount: 143_904 },
  { index: 5, fromKwh: 300, toKwh: 400, price: 3350, kwh: 0, amount: 0 },
  { index: 6, fromKwh: 400, toKwh: null, price: 3460, kwh: 0, amount: 0 },
];

const runningBill: RunningBill = {
  periodStart: '2026-11-15',
  periodEnd: '2026-12-14',
  status: 'open',
  coverage: 1,
  tariffStraddle: false,
  vatRate: 0.08,
  tariffDoc: 'QĐ 2892/QĐ-BCT',
  kwh: 248,
  amountBeforeVat: 583_604,
  vatAmount: 46_688,
  amountTotal: 630_292,
  tier: 4,
  tiers,
  todayKwh: 11.4,
  todayAmount: 36_900,
};

const contextForecast: BillForecast = {
  periodStart: '2026-11-15',
  periodEnd: '2026-12-14',
  kwh: 420,
  amount: 1_220_000,
  tier: 6,
  next: {
    tier: 6,
    fromKwh: 400,
    pricePerKwh: 3460,
    on: '2026-12-11',
    probability: 0.78,
  },
  basisDays: 30,
  asOf: '2026-12-02',
  method: 'context',
  modelVersion: 'ctx-v1',
  kwhP10: 385,
  kwhP50: 420,
  kwhP90: 460,
  amountP10: 1_120_000,
  amountP90: 1_330_000,
  change: {
    amount: 35_000,
    parts: { used: 7_000, weather: 28_000, unexplained: 0 },
  },
  accuracy: { source: 'backtest', errorPct: 4.1, cycles: 6 },
  simulated: [],
};

describe('cycleDay', () => {
  const start = '2026-11-15';
  const end = '2026-12-14';
  const at = (iso: string) => Date.parse(iso);

  test('counts days on Vietnam calendar boundaries', () => {
    expect(cycleDay(start, end, at('2026-11-15T01:00:00Z'))).toEqual({
      day: 1,
      total: 30,
      left: 29,
    });
    expect(cycleDay(start, end, at('2026-11-15T16:00:00Z')).day).toBe(1);
    expect(cycleDay(start, end, at('2026-11-15T17:30:00Z')).day).toBe(2);
  });

  test('clamps at the last day and never runs past it', () => {
    expect(cycleDay(start, end, at('2026-12-14T10:00:00Z'))).toEqual({
      day: 30,
      total: 30,
      left: 0,
    });
    expect(cycleDay(start, end, at('2026-12-20T10:00:00Z')).day).toBe(30);
  });
});

describe('forecastConfidence', () => {
  test('returns low with fewer than 14 basis days or under 20% of cycle passed', () => {
    expect(forecastConfidence({ ...contextForecast, basisDays: 10 })).toBe('low');
    expect(forecastConfidence({ ...contextForecast, asOf: '2026-11-18' })).toBe('low');
  });

  test('returns high at 21+ basis days and half or more of cycle passed', () => {
    expect(forecastConfidence(contextForecast)).toBe('high');
  });

  test('returns medium between low and high thresholds', () => {
    expect(forecastConfidence({ ...contextForecast, basisDays: 18 })).toBe('medium');
    expect(forecastConfidence({ ...contextForecast, asOf: '2026-11-24' })).toBe('medium');
  });
});

describe('changeSentence', () => {
  test('sorts reasons biggest first and drops zero/unknown parts', () => {
    expect(changeSentence(contextForecast)).toEqual({
      amount: 35_000,
      top: 'weather',
      parts: [
        ['weather', 28_000],
        ['used', 7_000],
      ],
    });
  });

  test('returns null below 2% and 10,000 VND or when change is absent', () => {
    expect(
      changeSentence({
        ...contextForecast,
        amount: 650_000,
        change: { amount: 9_000, parts: { weather: 9_000 } },
      }),
    ).toBeNull();
    expect(changeSentence({ ...contextForecast, change: null })).toBeNull();
  });
});

describe('bandPosition', () => {
  test('places a value inside its band, clamped, and returns 50 for a point', () => {
    expect(bandPosition(150, 100, 200)).toBe(50);
    expect(bandPosition(90, 100, 200)).toBe(0);
    expect(bandPosition(260, 100, 200)).toBe(100);
    expect(bandPosition(100, 100, 100)).toBe(50);
  });
});

describe('remainingToNextTier', () => {
  test('computes kWh remaining and price of the next tier', () => {
    expect(remainingToNextTier(runningBill)).toEqual({
      kwhLeft: 52,
      nextTier: 5,
      nextPrice: 3350,
    });
  });

  test('returns null when already on the top open tier', () => {
    expect(remainingToNextTier({ ...runningBill, tier: 6, kwh: 430 })).toBeNull();
  });
});

describe('percentChange', () => {
  test('guards zero denominators', () => {
    expect(percentChange(1_200_000, 0)).toBeNull();
    expect(percentChange(1_200_000, 1_000_000)).toBeCloseTo(0.2);
  });
});

describe('buildForecastChart', () => {
  const lastBill: PastBill = {
    periodStart: '2026-10-15',
    periodEnd: '2026-11-14',
    month: '2026-10',
    kwh: 390,
    cost: 1_120_000,
    coverage: 1,
    tariffStraddle: false,
  };

  test('accumulates real daily kWh, null before the first reading, never interpolated', () => {
    // The series builder starts at the first reading and fills later missing days with 0.
    const days = [
      // Previous cycle (2026-10-15 ..): the meter starts on its second day
      { date: '2026-10-16', value: 10 },
      { date: '2026-10-17', value: 20 },
      // Current cycle (2026-11-15 ..): no readings on day 2
      { date: '2026-11-15', value: 12 },
      { date: '2026-11-16', value: 18 },
      { date: '2026-11-17', value: 0 },
      { date: '2026-11-18', value: 15 },
    ];

    const chart = buildForecastChart(
      runningBill,
      contextForecast,
      days,
      lastBill,
      Date.parse('2026-11-18T05:00:00Z'),
    );

    expect(chart).not.toBeNull();
    expect(chart!.series).toHaveLength(30);
    // Real cumulative kWh up to today, nothing drawn after it
    expect(chart!.series.slice(0, 5)).toEqual([12, 30, 30, 45, null]);
    expect(chart!.highlightIndex).toBe(3);

    // Previous cycle: no value before its first reading
    expect(chart!.comparison?.values.slice(0, 3)).toEqual([null, 10, 30]);

    // Forecast continuation anchors on last real cumulative point (index 3 = 45 kWh) to periodEnd (420 kWh)
    expect(chart!.projected[2]).toBeNull();
    expect(chart!.projected[3]).toBe(45);
    expect(chart!.projected[29]).toBeCloseTo(420);
    expect(chart!.band?.points[3]).toEqual({ low: 45, high: 45 });
    expect(chart!.band?.points[29]).toEqual({ low: 385, high: 460 });
    expect(chart).not.toHaveProperty('reference');
  });

  test('returns null when there are no real daily readings in the current cycle', () => {
    const chart = buildForecastChart(
      runningBill,
      contextForecast,
      [{ date: '2026-10-15', value: 10 }],
      lastBill,
      Date.parse('2026-12-02T05:00:00Z'),
    );
    expect(chart).toBeNull();
  });

  test('omits fan band for weekday forecasts and omits comparison when previous cycle has no readings', () => {
    const weekdayForecast: BillForecast = {
      ...contextForecast,
      method: 'weekday',
      kwhP10: 420,
      kwhP90: 420,
      amountP10: 1_220_000,
      amountP90: 1_220_000,
    };
    const chart = buildForecastChart(
      runningBill,
      weekdayForecast,
      [
        { date: '2026-11-15', value: 14 },
        { date: '2026-11-16', value: 16 },
      ],
      undefined,
      Date.parse('2026-11-16T05:00:00Z'),
    );
    expect(chart).not.toBeNull();
    expect(chart!.band).toBeUndefined();
    expect(chart!.comparison).toBeUndefined();
    expect(chart!.series.slice(0, 3)).toEqual([14, 30, null]);
  });
});

describe('pastBillsSummary', () => {
  test('caps chart at 12 newest bills, computes average and delta against previous bill', () => {
    const bills: PastBill[] = Array.from({ length: 14 }, (_, i) => {
      const m = String((i % 12) + 1).padStart(2, '0');
      const year = i < 12 ? 2025 : 2026;
      return {
        periodStart: `${year}-${m}-01`,
        periodEnd: `${year}-${m}-28`,
        month: `${year}-${m}`,
        kwh: 300 + i * 10,
        cost: 1_000_000 + i * 50_000,
        coverage: i === 13 ? 0.9 : 1,
        tariffStraddle: false,
      };
    });
    const summary = pastBillsSummary(bills);
    expect(summary.recent).toHaveLength(12);
    expect(summary.rows).toHaveLength(12);
    // Newest first in rows, oldest first in recent
    expect(summary.rows[0].bill.periodStart).toBe('2026-02-01');
    expect(summary.recent[0].periodStart).toBe('2025-03-01');
    // Even the oldest of the 12 shown has delta from bills[1] (the 13th oldest)
    const oldestShownRow = summary.rows[summary.rows.length - 1];
    expect(oldestShownRow.change).toBeCloseTo(1_100_000 / 1_050_000 - 1);
    expect(summary.averageCost).toBeCloseTo(summary.recent.reduce((s, b) => s + b.cost, 0) / 12);
  });

  test('handles empty bill history cleanly', () => {
    expect(pastBillsSummary([])).toEqual({ recent: [], rows: [], averageCost: 0 });
  });
});

describe('device forecast helpers', () => {
  const makeDevice = (id: string, amount: number): DeviceForecast => ({
    deviceId: id,
    name: id,
    type: 'ac',
    simulated: false,
    method: 'model',
    confidence: 'medium',
    errorPct: 12,
    backtestDays: 14,
    nextDays: [
      { date: '2026-12-03', kwh: 2.5, kwhP10: 1.5, kwhP90: 3.5, amount: 7500 },
      { date: '2026-12-04', kwh: null, kwhP10: null, kwhP90: null, amount: null },
    ],
    kwh: 30,
    kwhP10: 20,
    kwhP90: 40,
    amount,
    explain: {
      usualKwhDay: 0.5,
      forecastKwhDay: 0.6,
      explainable: true,
      factors: [
        {
          key: 'temperature',
          kwhDay: 0.08,
          amount: 1680,
          now: 5,
          before: 9,
          recentTemp: null,
          usualTemp: null,
        },
      ],
      busiest: null,
    },
    advice: [],
  });

  test('sorts devices by forecast amount descending without mutating input', () => {
    const input = [makeDevice('small', 50_000), makeDevice('big', 400_000)];
    expect(sortDeviceForecasts(input).map((d) => d.deviceId)).toEqual(['big', 'small']);
    expect(input[0].deviceId).toBe('small');
  });

  test('computes weekTotals and versusUsual like web', () => {
    const device = makeDevice('ac', 400_000);
    expect(weekTotals(device.nextDays)).toEqual({ kwh: 2.5, amount: 7500 });
    expect(versusUsual(device.explain!)).toEqual({ dir: 'up', pct: 20 });
    expect(versusUsual({ ...device.explain!, forecastKwhDay: 0.51 }).dir).toBe('same');
  });
});

test('never joins a cached forecast to a different current billing cycle', () => {
  expect(cycleForecast(runningBill, contextForecast)).toBe(contextForecast);
  expect(
    cycleForecast(
      { ...runningBill, periodStart: '2026-12-15', periodEnd: '2027-01-14' },
      contextForecast,
    ),
  ).toBeUndefined();
  expect(cycleForecast(runningBill, null)).toBeNull();
});
