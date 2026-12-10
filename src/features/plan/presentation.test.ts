import { planStartOptions, planUsage, actionResult, planProgress } from './presentation';

test('offers today and up to six preceding valid plan start dates in Vietnam', () => {
  const now = Date.parse('2026-12-10T18:00:00Z');
  expect(planStartOptions('2026-12-09', '2026-12-20', now)).toEqual([
    '2026-12-11',
    '2026-12-10',
    '2026-12-09',
  ]);
  expect(planStartOptions('2026-12-12', '2026-12-20', now)).toEqual([]);
  expect(planStartOptions('2026-11-15', '2026-12-10', now)).toHaveLength(7);
});

const days: import('./schemas').PlanDay[] = [
  { date: '2026-12-01', expected: 10, actual: 9, devices: { heater: { expected: 3, actual: 2 } } },
  { date: '2026-12-03', expected: 10, actual: 5, devices: { heater: { expected: 3, actual: 3 } } },
  { date: '2026-12-08', expected: 10, actual: 11, devices: {} },
];

test('averages each measured week so the daily target can be compared to either view', () => {
  expect(planUsage(days, '2026-12-01', 'week')).toEqual([
    { date: '2026-12-01', actual: 7, expected: 10 },
    { date: '2026-12-08', actual: 11, expected: 10 },
  ]);
  expect(planUsage(days, '2026-12-01', 'day').map((point) => point.actual)).toEqual([9, 5, 11]);
});

test('counts only measured device days and requires the action reduction', () => {
  expect(actionResult(days, 'heater', 1)).toEqual({ met: 1, measured: 2 });
  expect(actionResult(days, null, 1)).toEqual({ met: 0, measured: 0 });
});

test('keeps the signed saving and clamps the progress for more usage or a surpassed goal', () => {
  expect(planProgress(days, [{ kwh: 4 }])).toEqual({ saved: 5, target: 4, percent: 100 });
  expect(planProgress(days.slice(-1), [{ kwh: 4 }])).toEqual({ saved: -1, target: 4, percent: 0 });
});
