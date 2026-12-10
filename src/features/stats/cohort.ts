export type CohortPercentiles = {
  p10: number;
  p33: number;
  p66: number;
  p90: number;
};

/**
 * The share of similar homes that use less than `kwh` (0..1), read between the cohort's
 * percentiles in a straight line, with 0 and 1 beyond 5% under the 10th and 5% over the 90th.
 */
export function shareBelow(kwh: number, c: CohortPercentiles): number {
  const points: [number, number][] = [
    [c.p10 * 0.5, 0],
    [c.p10, 0.1],
    [c.p33, 0.33],
    [c.p66, 0.66],
    [c.p90, 0.9],
    [c.p90 * 1.5, 1],
  ];
  if (kwh <= points[0][0]) return 0;
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x0, y0] = points[i - 1];
    if (kwh <= x1) {
      if (x1 === x0) return y1;
      return y0 + ((kwh - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return 1;
}

/** The median, between the 33rd and 66th percentiles. */
export const median = (c: CohortPercentiles): number => (c.p33 + c.p66) / 2;

export type PeerSummary = {
  shareBelow: number;
  more: boolean;
  pct: number;
  deltaFromMedian: number;
};

/** Matches web `PeerCompare`: share of similar homes using more/less and kWh delta vs median. */
export function peerSummary(kwh: number, c: CohortPercentiles): PeerSummary {
  const share = shareBelow(kwh, c);
  const more = share >= 0.5;
  return {
    shareBelow: share,
    more,
    pct: more ? share : 1 - share,
    deltaFromMedian: kwh - median(c),
  };
}
