import { DAY_MS, vnMidnight } from '@/lib/time';

import type { AwayPeriod } from './schemas';

export type AwayBandSpan = {
  /** Normalized start position in [0, 1]. */
  start: number;
  /** Normalized end position in [0, 1]. */
  end: number;
};

/**
 * Clips away periods to `[rangeStart, rangeEnd]` (epoch ms) and returns sorted, merged
 * normalized spans in `[0, 1]`. Returns `[]` when the range is empty or nothing overlaps.
 */
export function awayBandsInRange(
  periods: readonly AwayPeriod[] | undefined,
  rangeStart: number,
  rangeEnd: number,
): AwayBandSpan[] {
  if (!periods || periods.length === 0) return [];
  if (!Number.isFinite(rangeStart) || !Number.isFinite(rangeEnd) || rangeEnd <= rangeStart) {
    return [];
  }

  const span = rangeEnd - rangeStart;
  const clipped: AwayBandSpan[] = [];
  for (const period of periods) {
    if (
      !Number.isFinite(period.start) ||
      !Number.isFinite(period.end) ||
      period.end <= period.start
    ) {
      continue;
    }
    const start = Math.max(period.start, rangeStart);
    const end = Math.min(period.end, rangeEnd);
    if (end <= start) continue;
    clipped.push({
      start: (start - rangeStart) / span,
      end: (end - rangeStart) / span,
    });
  }

  if (clipped.length <= 1) return clipped;
  clipped.sort((a, b) => a.start - b.start || a.end - b.end);

  const merged: AwayBandSpan[] = [clipped[0]];
  for (let i = 1; i < clipped.length; i++) {
    const prev = merged[merged.length - 1];
    const next = clipped[i];
    if (next.start <= prev.end) {
      prev.end = Math.max(prev.end, next.end);
    } else {
      merged.push(next);
    }
  }
  return merged;
}

/**
 * Away spans over a day-based chart spanning `firstDate` through `lastDate` inclusive (VN local days).
 * `bars` gives each day an equal slot; `line` plots day i at i/(n-1), so a day is centred on its point.
 */
export function awayBandsForDays(
  periods: readonly AwayPeriod[] | undefined,
  firstDate: string | undefined,
  lastDate: string | undefined,
  layout: 'bars' | 'line' = 'bars',
): AwayBandSpan[] {
  if (!firstDate || !lastDate) return [];
  const first = vnMidnight(firstDate);
  const slots = awayBandsInRange(periods, first, vnMidnight(lastDate) + DAY_MS);
  if (layout === 'bars') return slots;
  const days = Math.round((vnMidnight(lastDate) - first) / DAY_MS) + 1;
  if (days < 2) return [];
  return slots
    .map(({ start, end }) => ({
      start: Math.max(0, (start * days - 0.5) / (days - 1)),
      end: Math.min(1, (end * days - 0.5) / (days - 1)),
    }))
    .filter((band) => band.end > band.start);
}

/**
 * Away spans over a line chart with one point per period (a day or a week, `first`..`last` local dates).
 * A point is away when any day of its period is; runs of away points become one band centred on i/(n-1).
 */
export function awayBandsForPeriodPoints(
  periods: readonly AwayPeriod[] | undefined,
  points: readonly { first: string; last: string }[],
): AwayBandSpan[] {
  const n = points.length;
  if (n < 2) return [];
  const flags = points.map(
    ({ first, last }) =>
      awayBandsInRange(periods, vnMidnight(first), vnMidnight(last) + DAY_MS).length > 0,
  );
  const bands: AwayBandSpan[] = [];
  for (let i = 0; i < n; i++) {
    if (!flags[i]) continue;
    let j = i;
    while (j + 1 < n && flags[j + 1]) j++;
    bands.push({ start: Math.max(0, (i - 0.5) / (n - 1)), end: Math.min(1, (j + 0.5) / (n - 1)) });
    i = j;
  }
  return bands;
}

/** Away spans over a timestamped series chart (requires at least 2 points). */
export function awayBandsForPoints(
  periods: readonly AwayPeriod[] | undefined,
  points: readonly { ts: number }[],
): AwayBandSpan[] {
  if (points.length < 2) return [];
  return awayBandsInRange(periods, points[0].ts, points[points.length - 1].ts);
}

/** True when away spans (already merged) cover at least half of the visible range. */
export const isMostlyAway = (bands: readonly AwayBandSpan[]) =>
  bands.reduce((sum, band) => sum + (band.end - band.start), 0) >= 0.5 - 1e-9;
