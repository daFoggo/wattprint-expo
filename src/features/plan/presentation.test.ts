import { planStartOptions, planWeeklyOutcomes, planProgress } from './presentation';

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

const days: import('./schemas').PlanDay[] = [
  { date: '2026-12-01', expected: 10, actual: 9, devices: { heater: { expected: 3, actual: 2 } } },
  { date: '2026-12-03', expected: 10, actual: 5, devices: { heater: { expected: 3, actual: 3 } } },
  { date: '2026-12-08', expected: 10, actual: 11, devices: {} },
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
      { from_kwh: 0, to_kwh: 50, price_per_kwh: 2000 },
      { from_kwh: 50, to_kwh: null, price_per_kwh: 3000 },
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
