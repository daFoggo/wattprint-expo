import {
  planActionComparisons,
  planAwayBands,
  planDeviceSeries,
  planDeviceWindow,
  planMetrics,
  planProgress,
  planStartOptions,
  planWeeklyOutcomes,
  summarizePlanHistory,
} from '@/features/plan/presentation';
import { planReadSchema, type Plan, type PlanRecord } from '@/features/plan/schemas';

test('offers all eligible plan start dates in Vietnam', () => {
  const now = Date.parse('2026-12-10T18:00:00Z');
  expect(planStartOptions('2026-12-09', '2026-12-20', now)).toEqual([
    '2026-12-11',
    '2026-12-10',
    '2026-12-09',
  ]);
  expect(planStartOptions('2026-12-12', '2026-12-20', now)).toEqual([]);
  expect(planStartOptions('2026-11-15', '2026-12-10', now)).toHaveLength(26);
});

const days: import('@/features/plan/schemas').PlanDay[] = [
  {
    date: '2026-12-01',
    expected: 10,
    actual: 9,
    devices: { heater: { expected: 3, actual: 2 } },
    away: false,
  },
  {
    date: '2026-12-03',
    expected: 10,
    actual: 5,
    devices: { heater: { expected: 3, actual: 3 } },
    away: false,
  },
  { date: '2026-12-08', expected: 10, actual: 11, devices: {}, away: false },
];

test('totals measured weekly savings and derives noise from the number of readings', () => {
  expect(planWeeklyOutcomes(days, '2026-12-01', 2)).toEqual([
    { week: 1, saved: 6, band: 4 * Math.sqrt(2), outcome: 'saving' },
    { week: 2, saved: -1, band: 4, outcome: 'early' },
  ]);
});

test('keeps the signed saving and clamps the progress for more usage or a surpassed goal', () => {
  expect(planProgress(days, [{ kwh: 4 }])).toEqual({ saved: 5, target: 4, percent: 100 });
  expect(planProgress(days.slice(-1), [{ kwh: 4 }])).toEqual({ saved: -1, target: 4, percent: 0 });
});

test('prices progress at the frozen forecast across a tier boundary', () => {
  const tariff = {
    forecastKwh: 55,
    tiers: [
      { fromKwh: 0, toKwh: 50, price: 2000 },
      { fromKwh: 50, toKwh: null, price: 3000 },
    ],
    vat: 0.08,
  };
  expect(planProgress([{ ...days[0], actual: 7 }], [{ kwh: 10 }], tariff)).toEqual({
    saved: 3,
    target: 10,
    savedAmount: 9720,
    targetAmount: 27000,
    percent: 36,
  });
});

const active: Plan = {
  id: 'recent',
  startOn: '2026-12-01',
  endOn: '2026-12-10',
  forecastKwh: 55,
  sigma: 2,
  modelVersion: 'v3',
  status: 'active',
  days,
  actions: [
    {
      deviceId: 'heater',
      key: 'heater_setpoint',
      label: 'Heater',
      baseline: 3,
      kwh: 10,
      amount: 0,
      watts: null,
    },
    {
      deviceId: 'fridge',
      key: 'fridge_check',
      label: 'Fridge',
      baseline: 2,
      kwh: 10,
      amount: 0,
      watts: null,
    },
  ],
};

test('uses recorded device readings first and restricts the fallback to the stop date', () => {
  const stoppedAt = '2026-12-04T17:00:00Z';
  const { until, deviceIds } = planDeviceWindow(active, '2026-12-08', stoppedAt);
  expect(until).toBe('2026-12-05');
  expect(deviceIds).toEqual(['fridge']);
  expect(planDeviceWindow(active, active.startOn).deviceIds).toEqual([]);
  const rows = planActionComparisons(
    active,
    until,
    new Map([
      [
        'fridge',
        [
          { date: '2026-12-03', kwh: 1 },
          { date: '2026-12-05', kwh: 4 },
        ],
      ],
    ]),
  );
  expect(rows.map(({ vs }) => vs)).toEqual([
    { now: 2.5, before: 3, weather: true },
    { now: 1, before: 2, weather: false },
  ]);
  expect(planDeviceSeries(active, 'heater')).toEqual([
    { expected: 3, actual: 2 },
    { expected: 3, actual: 3 },
    null,
  ]);
});

test('summarizes completed plans by year and preserves the measured usage target', () => {
  const recent: PlanRecord = { ...active, status: 'stopped', stoppedAt: null, mine: true };
  const older: PlanRecord = { ...recent, id: 'older', startOn: '2025-12-01', days: [] };
  expect(planMetrics(recent, recent, '2026-12-31')).toMatchObject({
    duration: 10,
    day: 10,
    allowed: 8,
    actualDays: 3,
    completed: { whole: true, saved: 5 },
  });
  const history = summarizePlanHistory([recent, older]);
  expect([...history.byYear.keys()]).toEqual(['2026', '2025']);
  expect(history.total).toBe(5);
  expect(history.worth).toBeNull();
});

test('defaults a missing PlanDay.away to false and rejects a non-boolean one', () => {
  const base = {
    id: 'd456fac8-48dc-4b71-ac23-dae3f7971280',
    start_on: '2026-12-01',
    end_on: '2026-12-10',
    model_version: 'v3',
    sigma: 1.5,
    bias: 0,
    forecast_kwh: 100,
    actions: [],
    status: 'active',
    created_at: '2026-12-01T00:00:00+07:00',
  };
  const parsed = planReadSchema.parse({
    ...base,
    days: [
      { date: '2026-12-01', expected: 10, actual: 9 },
      { date: '2026-12-02', expected: 10, actual: 2, away: true },
    ],
  });
  expect(parsed.days.map((d) => d.away)).toEqual([false, true]);
  expect(() =>
    planReadSchema.parse({
      ...base,
      days: [{ date: '2026-12-03', expected: 10, actual: 8, away: 'unknown' }],
    }),
  ).toThrow();
});

test('excludes away days from plan totals, weekly outcomes, device averages, and builds away bands', () => {
  const withAway = [
    ...days,
    {
      date: '2026-12-04',
      expected: 10,
      actual: 1,
      devices: { heater: { expected: 3, actual: 0 } },
      away: true,
    },
    {
      date: '2026-12-05',
      expected: 10,
      actual: 1,
      devices: {},
      away: true,
    },
  ];
  // The two away days (saved 9 kWh each) must NOT be added to progress, weekly sums, or outcome.
  expect(planProgress(withAway, [{ kwh: 10 }])).toEqual({ saved: 5, target: 10, percent: 50 });
  expect(planWeeklyOutcomes(withAway, '2026-12-01', 2)).toEqual([
    { week: 1, saved: 6, band: 4 * Math.sqrt(2), outcome: 'saving' },
    { week: 2, saved: -1, band: 4, outcome: 'early' },
  ]);
  const planWithAway: PlanRecord = {
    ...active,
    days: withAway,
    status: 'stopped',
    stoppedAt: null,
    mine: true,
  };
  expect(planMetrics(planWithAway, planWithAway, '2026-12-31')).toMatchObject({
    saved: 5,
    actualDays: 3,
    allowed: 8,
    completed: { saved: 5 },
  });
  const rows = planActionComparisons(planWithAway, '2026-12-10');
  expect(rows[0].vs).toEqual({ now: 2.5, before: 3, weather: true });

  expect(planAwayBands(withAway, 'Away')).toEqual([{ start: 0.6, end: 1, label: 'Away' }]);
  expect(planAwayBands(days, 'Away')).toEqual([]);
});
