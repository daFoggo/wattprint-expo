import {
  hasUnfinishedPowerBucket,
  startRange,
  todaySoFar,
  usualBand,
  usualWatts,
} from './expected';

test('marks only the last bucket whose end is more than one minute away', () => {
  const ts = Date.parse('2026-12-12T03:00:00Z');
  expect(hasUnfinishedPowerBucket('week', [{ ts, watts: 140 }], ts + 30 * 60_000)).toBe(true);
  expect(hasUnfinishedPowerBucket('week', [{ ts, watts: 140 }], ts + 59 * 60_000)).toBe(false);
  expect(hasUnfinishedPowerBucket('month', [{ ts, watts: 140 }], ts + 23 * 3_600_000)).toBe(true);
  expect(hasUnfinishedPowerBucket('day', [], ts)).toBe(false);
});

const H = (iso: string) => Date.parse(iso);

describe('startRange', () => {
  const p = (ts: number) => ({ ts, watts: 100 });

  test('opens on the first range when it has readings', () => {
    expect(startRange({ day: [p(1)], week: [p(1)] })).toBe('day');
  });

  test('skips ranges with no readings, so a meter gap does not open on an empty chart', () => {
    expect(startRange({ day: [], week: [], month: [p(1)] })).toBe('month');
  });

  test('stays on the first range when none has readings', () => {
    expect(startRange({ day: [], week: [] })).toBe('day');
  });
});

describe('expected hours', () => {
  test('draw the usual as watts under each chart step, or nothing when an hour is missing', () => {
    const hours = [
      { ts: H('2026-11-21T03:00:00Z'), p10: 0.4, p50: 0.9, p90: 1.4, kwh: null },
      { ts: H('2026-11-21T04:00:00Z'), p10: 0.6, p50: 1.2, p90: 1.8, kwh: null },
    ];
    const steps = [H('2026-11-21T03:00:00Z'), H('2026-11-21T03:45:00Z'), H('2026-11-21T04:15:00Z')];
    expect(usualWatts(steps, hours)).toEqual([900, 900, 1200]);
    expect(usualWatts([H('2026-11-21T05:00:00Z')], hours)).toBeNull();
  });

  test('builds the p10..p90 watt band per step and returns null when no hour matches', () => {
    const hours = [{ ts: H('2026-11-21T03:00:00Z'), p10: 0.4, p50: 0.9, p90: 1.4, kwh: null }];
    expect(usualBand([H('2026-11-21T03:15:00Z'), H('2026-11-21T04:00:00Z')], hours)).toEqual([
      { low: 400, high: 1400 },
      null,
    ]);
    expect(usualBand([H('2026-11-21T05:00:00Z')], hours)).toBeNull();
  });

  test('sum todays measured hours against what was expected for them', () => {
    const hours = [
      { ts: H('2026-11-20T16:00:00Z'), p10: 0, p50: 5, p90: 0, kwh: 9 }, // yesterday in Hanoi
      { ts: H('2026-11-20T17:00:00Z'), p10: 0, p50: 1, p90: 0, kwh: 1.5 },
      { ts: H('2026-11-20T18:00:00Z'), p10: 0, p50: 1, p90: 0, kwh: 0.5 },
      { ts: H('2026-11-20T19:00:00Z'), p10: 0, p50: 1, p90: 0, kwh: null }, // not measured
    ];
    expect(todaySoFar(hours, H('2026-11-20T20:10:00Z'))).toEqual({
      actual: 2,
      expected: 2,
    });
    expect(todaySoFar([], H('2026-11-20T20:10:00Z'))).toBeNull();
  });
});
