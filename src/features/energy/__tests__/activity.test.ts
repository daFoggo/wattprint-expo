import { activityByHour } from '@/features/energy/activity';

const HOUR = 3_600_000;
// 14:00 in Vietnam on 2026-12-12 (07:00 UTC).
const two = Date.parse('2026-12-12T14:00:00+07:00');
const run = (at: number, kwh: number, end: number | null = at) => ({
  start: at - 600_000,
  end,
  at,
  device: `d${at}`,
  name: 'Kettle',
  kwh,
});

test('groups newest-first runs under their Vietnam hour, with the hour’s count and kWh', () => {
  const runs = [run(two + 50 * 60_000, 0.25), run(two + 5 * 60_000, 0.5), run(two - 1, 0.4)];
  expect(activityByHour(runs)).toEqual([
    { hour: two, runs: [runs[0], runs[1]], kwh: 0.75 },
    { hour: two - HOUR, runs: [runs[2]], kwh: 0.4 },
  ]);
});

test('no runs, no hours', () => {
  expect(activityByHour([])).toEqual([]);
});
