import { median, peerSummary, shareBelow } from '@/features/energy/cohort';

const cohort = {
  cohortKey: 'all',
  period: '2026-11-09',
  homes: 35,
  days: 30,
  p10: 130,
  p33: 187,
  p66: 274,
  p90: 403,
  kwh: 200,
};

describe('shareBelow', () => {
  test('is the percentile at each published point', () => {
    expect(shareBelow(130, cohort)).toBeCloseTo(0.1);
    expect(shareBelow(274, cohort)).toBeCloseTo(0.66);
    expect(shareBelow(403, cohort)).toBeCloseTo(0.9);
  });

  test('reads between points in a straight line', () => {
    expect(shareBelow((274 + 403) / 2, cohort)).toBeCloseTo(0.78);
  });

  test('stays within 0 and 1', () => {
    expect(shareBelow(10, cohort)).toBe(0);
    expect(shareBelow(5000, cohort)).toBe(1);
  });
});

describe('median and peerSummary', () => {
  test('computes midpoint between p33 and p66', () => {
    expect(median(cohort)).toBeCloseTo(230.5);
  });

  test('reports less-than share below median and more-than share at or above median', () => {
    const low = peerSummary(200, cohort);
    expect(low.more).toBe(false);
    expect(low.pct).toBeCloseTo(1 - shareBelow(200, cohort));
    expect(low.deltaFromMedian).toBeCloseTo(200 - 230.5);

    const high = peerSummary(320, cohort);
    expect(high.more).toBe(true);
    expect(high.pct).toBeCloseTo(shareBelow(320, cohort));
  });
});
