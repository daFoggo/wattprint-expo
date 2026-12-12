import { DAY, HOUR, localMidnight } from './days';

export type PowerRange = 'day' | 'week' | 'month' | 'quarter';
export type PowerPoint = { ts: number; watts: number };

export const POWER_RANGES: Record<PowerRange, { days: number; maxPoints: number }> = {
  day: { days: 1, maxPoints: 96 },
  week: { days: 7, maxPoints: 168 },
  month: { days: 30, maxPoints: 120 },
  quarter: { days: 90, maxPoints: 90 },
};

export type ExpectedHour = {
  ts: number;
  p10: number;
  p50: number;
  p90: number;
  kwh: number | null;
};

/**
 * The range a power chart opens on: the first with readings,
 * so a meter gap in the last day does not open empty.
 */
export function startRange(ranges: Partial<Record<PowerRange, readonly PowerPoint[]>>): PowerRange {
  const keys = Object.keys(ranges) as PowerRange[];
  return keys.find((k) => (ranges[k]?.length ?? 0) > 0) ?? keys[0] ?? 'day';
}

export function hasUnfinishedPowerBucket(
  range: PowerRange,
  points: readonly PowerPoint[],
  now: number,
) {
  const last = points.at(-1);
  const interval = range === 'day' || range === 'week' ? HOUR : DAY;
  return last !== undefined && last.ts + interval > now + 60_000;
}

/** The usual draw (W) under each chart step: its hour's expected kWh; null when any step's hour is missing. */
export function usualWatts(
  steps: readonly number[],
  hours: readonly ExpectedHour[],
): number[] | null {
  if (steps.length === 0) return null;
  const byHour = new Map(hours.map((h) => [h.ts, h.p50]));
  const out: number[] = [];
  for (const ts of steps) {
    const kwh = byHour.get(Math.floor(ts / HOUR) * HOUR);
    if (kwh === undefined) return null;
    out.push(kwh * 1000);
  }
  return out;
}

/**
 * Shaded P10–P90 usual range (W) under each chart step for `LineChart`'s `band` prop.
 * Returns null when no step matches an expected hour.
 */
export function usualBand(
  steps: readonly number[],
  hours: readonly ExpectedHour[],
): ({ low: number; high: number } | null)[] | null {
  if (steps.length === 0 || hours.length === 0) return null;
  const byHour = new Map(hours.map((h) => [h.ts, h]));
  let matched = false;
  const out = steps.map((ts) => {
    const hour = byHour.get(Math.floor(ts / HOUR) * HOUR);
    if (!hour) return null;
    matched = true;
    return { low: hour.p10 * 1000, high: hour.p90 * 1000 };
  });
  return matched ? out : null;
}

/** Today's measured kWh (local day) against what the model expected for those same hours; null without any. */
export function todaySoFar(
  hours: readonly ExpectedHour[],
  now: number,
): { actual: number; expected: number } | null {
  const midnight = localMidnight(now);
  const today = hours.filter((h) => h.ts >= midnight && h.ts < now && h.kwh !== null);
  if (today.length === 0) return null;
  let actual = 0;
  let expected = 0;
  for (const h of today) {
    actual += h.kwh ?? 0;
    expected += h.p50;
  }
  return { actual, expected };
}
