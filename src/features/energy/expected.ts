import { DAY_MS as DAY, HOUR_MS as HOUR } from '@/lib/time';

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

/** Measured kWh of the last 24 h (the day chart's window) against the model's for the same hours. */
export function lastDaySoFar(
  hours: readonly ExpectedHour[],
  now: number,
): { actual: number; expected: number } | null {
  const measured = hours.filter((h) => h.ts >= now - DAY && h.ts < now && h.kwh !== null);
  if (measured.length === 0) return null;
  let actual = 0;
  let expected = 0;
  for (const h of measured) {
    actual += h.kwh ?? 0;
    expected += h.p50;
  }
  return { actual, expected };
}
