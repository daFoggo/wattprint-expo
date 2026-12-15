import { formatVnDayLabel, vnDayKey } from '@/lib/format';

import { DAY_MS as DAY, monthBefore, vnMidnight } from '@/lib/time';

export type BaselineDay = { date: string; watts: number };

/**
 * The home's background load (W): the median of the last 7 whole days' lowest draw,
 * so one odd day does not move it. Null with fewer than 7 such days.
 */
export function backgroundLoad(baseline: readonly BaselineDay[], now: number): number | null {
  const today = vnDayKey(now);
  const week = baseline
    .filter((d) => d.date < today)
    .slice(-7)
    .map((d) => d.watts)
    .sort((a, b) => a - b);
  return week.length === 7 ? week[3] : null;
}

/** A local date ("YYYY-MM-DD") as words in `locale`, e.g. "Thu, Nov 12". Pure: no clock. */
export function dayLabel(
  date: string,
  locale: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  },
): string {
  return formatVnDayLabel(date, locale, options);
}

export type Day = { date: string; value: number };

export type PeriodPair = {
  first: string;
  last: string;
  current: number;
  previous: number;
};

/**
 * The newest `count` runs of `size` days against the `count` runs before them, oldest first.
 * Null when there are fewer than 2 * count * size days. size 1 = day by day, size 7 = week by week.
 */
export function comparePeriods(
  days: readonly Day[],
  size: number,
  count: number,
): PeriodPair[] | null {
  const need = 2 * size * count;
  if (days.length < need) return null;
  const tail = days.slice(-need);
  const sum = (from: number) => tail.slice(from, from + size).reduce((s, d) => s + d.value, 0);
  return Array.from({ length: count }, (_, i) => {
    const at = (count + i) * size;
    return {
      first: tail[at].date,
      last: tail[at + size - 1].date,
      current: sum(at),
      previous: sum(i * size),
    };
  });
}

export type DailyRawPoint = {
  ts: string;
  energyWh: number;
  minW: number;
};

/**
 * Builds the continuous local-day kWh series and positive daily baseline draw from raw `/energy/series` points.
 * Matches web `getDashboard` (`features/energy/queries.ts`).
 */
export function buildDailySeries(
  points: readonly DailyRawPoint[],
  now: number,
  byDay: boolean,
  todayKwh: number | null,
): { days: Day[]; baseline: BaselineDay[] } {
  const today = vnMidnight(now);
  const kwh = new Map(points.map((p) => [vnDayKey(p.ts), p.energyWh / 1000]));
  const baseline: BaselineDay[] = byDay
    ? []
    : points.filter((p) => p.minW > 0).map((p) => ({ date: vnDayKey(p.ts), watts: p.minW }));

  if (byDay) kwh.set(vnDayKey(today), todayKwh ?? 0);

  const first = points[0] ? vnMidnight(Date.parse(points[0].ts)) : today;
  const count = Math.max(0, Math.round((today - first) / DAY) + 1);
  const days: Day[] = Array.from({ length: count }, (_, i) => {
    const date = vnDayKey(first + i * DAY);
    return { date, value: kwh.get(date) ?? 0 };
  });

  return { days, baseline };
}

const runningTotal = (values: readonly number[]): number[] => {
  let sum = 0;
  return values.map((v) => {
    sum += v;
    return sum;
  });
};

export type CycleComparison = {
  dates: string[];
  current: number[];
  previous: number[];
  changeRatio: number | null;
};

/**
 * Running total for the cycle starting on `start` ("YYYY-MM-DD") against the cycle a month before.
 * Change counts whole days only (today is still running). Matches web `CycleCompare`.
 */
export function buildCycleComparison(days: readonly Day[], start: string): CycleComparison | null {
  const current = days.filter((d) => d.date >= start);
  if (current.length === 0) return null;
  const byDate = new Map(days.map((d) => [d.date, d.value]));
  const before = vnMidnight(monthBefore(start));
  const previousDaily = current.map((_, i) => byDate.get(vnDayKey(before + i * DAY)) ?? 0);
  const currentRunning = runningTotal(current.map((d) => d.value));
  const previousRunning = runningTotal(previousDaily);
  const whole = current.length - 1;
  const prevWhole = whole > 0 ? previousRunning[whole - 1] : 0;
  const changeRatio = whole > 0 && prevWhole > 0 ? currentRunning[whole - 1] / prevWhole - 1 : null;

  return {
    dates: current.map((d) => d.date),
    current: currentRunning,
    previous: previousRunning,
    changeRatio,
  };
}

const TREND_SPAN = 30;
const TREND_ROLL = 7;

export type DailyTrendData = {
  days: Day[];
  total: number;
  previousTotal: number | null;
  rollingAverage: number[];
};

/**
 * Last 30 whole days, with each day's trailing 7-day average.
 * Matches web `DailyTrend`.
 */
export function buildDailyTrend(days: readonly Day[]): DailyTrendData | null {
  const whole = days.slice(0, -1);
  if (whole.length < TREND_SPAN + TREND_ROLL) return null;
  const start = whole.length - TREND_SPAN;
  const slice = whole.slice(start);
  const total = slice.reduce((s, d) => s + d.value, 0);
  const before = whole.slice(Math.max(0, start - TREND_SPAN), start);
  const previousTotal =
    before.length === TREND_SPAN ? before.reduce((s, d) => s + d.value, 0) : null;

  const rollingAverage = slice.map((_, i) => {
    const end = start + i + 1;
    return whole.slice(end - TREND_ROLL, end).reduce((sum, day) => sum + day.value, 0) / TREND_ROLL;
  });
  return { days: slice, total, previousTotal, rollingAverage };
}

const HOURS_IN_30_DAYS = 24 * 30;
const HOURS_PER_YEAR = 8_760;

export function standbyEstimates(watts: number, price: number | null) {
  const thirtyDayKwh = (watts * HOURS_IN_30_DAYS) / 1000;
  const yearKwh = (watts * HOURS_PER_YEAR) / 1000;

  return {
    yearKwh,
    thirtyDayCost: price === null ? null : thirtyDayKwh * price,
    yearCost: price === null ? null : yearKwh * price,
  };
}

export function periodDelta(current: number, previous: number | null) {
  return previous !== null && previous > 0 ? (current - previous) / previous : null;
}

export function usagePeriodSummary(pairs: readonly PeriodPair[]) {
  const totalCurrent = pairs.reduce((sum, pair) => sum + pair.current, 0);
  const totalPrevious = pairs.reduce((sum, pair) => sum + pair.previous, 0);
  return { average: totalCurrent / pairs.length, delta: periodDelta(totalCurrent, totalPrevious) };
}

export function usageCycleStart(now: number, bill: { periodStart: string } | null) {
  return bill === null ? `${vnDayKey(now).slice(0, 8)}01` : bill.periodStart;
}
