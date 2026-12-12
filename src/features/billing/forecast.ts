import type { LineBandPoint } from '@/components/line-chart';

import type {
  BillForecast,
  DeviceForecast,
  DeviceForecastDay,
  DeviceForecastExplain,
  PastBill,
  RunningBill,
} from './schemas';

export type ForecastConfidence = 'high' | 'medium' | 'low';

export const CHANGE_PARTS = [
  'used',
  'weather',
  'calendar',
  'occupancy',
  'trend',
  'unexplained',
] as const;
export type ChangePart = (typeof CHANGE_PARTS)[number];

const DAY_MS = 86_400_000;
const CHANGE_MIN_VND = 10_000;
const CHANGE_MIN_SHARE = 0.02;
const MAX_PAST_BILLS = 12;

const utcDay = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / DAY_MS;
const vnMidnight = (date: string) => Date.parse(`${date}T00:00:00+07:00`);

/** Where `now` falls in the cycle, on Vietnam calendar days: day 1 is the start, `left` whole days after today. */
export function cycleDay(start: string, end: string, now: number) {
  const total = Math.max(1, Math.round((vnMidnight(end) - vnMidnight(start)) / DAY_MS) + 1);
  const day = Math.min(Math.max(Math.floor((now - vnMidnight(start)) / DAY_MS) + 1, 1), total);
  return { day, total, left: total - day };
}

/** Share of the cycle behind the day the forecast was made (0 to 1). */
export function cyclePassed(forecast: BillForecast): number {
  const span = Math.max(1, utcDay(forecast.periodEnd) - utcDay(forecast.periodStart) + 1);
  return (utcDay(forecast.asOf) - utcDay(forecast.periodStart)) / span;
}

/** Forecast confidence from basis days learned and share of the cycle already behind. */
export function forecastConfidence(forecast: BillForecast): ForecastConfidence {
  const passed = cyclePassed(forecast);
  if (forecast.basisDays < 14 || passed < 0.2) return 'low';
  return forecast.basisDays >= 21 && passed >= 0.5 ? 'high' : 'medium';
}

/**
 * Why the forecast moved since yesterday, biggest reason first; null when the move is under 2% and 10,000 VND
 * (matching the web dashboard) or there is nothing to explain.
 */
export function changeSentence(
  forecast: BillForecast,
): { amount: number; top: ChangePart; parts: [ChangePart, number][] } | null {
  if (!forecast.change) return null;
  const bar = Math.min(CHANGE_MIN_VND, CHANGE_MIN_SHARE * forecast.amount);
  if (Math.abs(forecast.change.amount) < bar) return null;
  const parts = Object.entries(forecast.change.parts)
    .filter(
      (entry): entry is [ChangePart, number] =>
        (CHANGE_PARTS as readonly string[]).includes(entry[0]) && Math.round(entry[1]) !== 0,
    )
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  if (parts.length === 0) return null;
  return { amount: forecast.change.amount, top: parts[0][0], parts };
}

/** Where `value` sits in the band `low`–`high`, as a % clamped to 0–100; 50 when the band is a point. */
export const bandPosition = (value: number, low: number, high: number): number =>
  high > low ? Math.min(100, Math.max(0, (100 * (value - low)) / (high - low))) : 50;

/** Remaining kWh before crossing into the next tier, or null when already on the open top tier. */
export function remainingToNextTier(
  bill: RunningBill,
): { kwhLeft: number; nextTier: number; nextPrice: number } | null {
  const currentIndex = bill.tiers.findIndex((tier) => tier.index === bill.tier);
  if (currentIndex < 0) return null;
  const current = bill.tiers[currentIndex];
  const next = bill.tiers[currentIndex + 1];
  if (current.toKwh === null || !next) return null;
  return {
    kwhLeft: Math.max(0, current.toKwh - bill.kwh),
    nextTier: next.index,
    nextPrice: next.price,
  };
}

export const dailyAverageCost = (bill: RunningBill, elapsedDays: number): number =>
  elapsedDays > 0 ? bill.amountTotal / elapsedDays : 0;

export const percentChange = (current: number, previous: number): number | null =>
  previous > 0 ? current / previous - 1 : null;

export function cycleForecast(
  bill: Pick<RunningBill, 'periodStart' | 'periodEnd'> | null | undefined,
  forecast: BillForecast | null | undefined,
) {
  if (!forecast) return forecast;
  return forecast.periodStart === bill?.periodStart && forecast.periodEnd === bill.periodEnd
    ? forecast
    : undefined;
}

export type DailyEnergyPoint = {
  date: string;
  value: number;
};

export type ForecastChartData = {
  series: (number | null)[];
  projected: (number | null)[];
  band?: { points: LineBandPoint[]; tone: 'primary' };
  comparison?: { values: (number | null)[]; style: 'solid' };
  highlightIndex: number;
};

const addIsoDays = (iso: string, offset: number): string =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + offset * DAY_MS).toISOString().slice(0, 10);

const monthBeforeIso = (iso: string): string => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const last = new Date(Date.UTC(y, m - 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 2, Math.min(d, last))).toISOString().slice(0, 10);
};

/**
 * Cumulative kWh trajectory across the billing cycle for `LineChart`:
 * real daily cumulative totals from `/energy/series`, never interpolated (days before the first
 * reading are `null`; a later day without readings arrives from the series builder as 0 kWh),
 * dashed forecast continuation from the last measured day to `periodEnd` (with P10–P90 fan for context forecasts),
 * real previous-cycle cumulative totals when present.
 * Returns `null` when no daily readings exist in the current cycle yet.
 */
export function buildForecastChart(
  bill: RunningBill,
  forecast: BillForecast,
  days: readonly DailyEnergyPoint[],
  lastBill: PastBill | undefined,
  now: number,
): ForecastChartData | null {
  const { day, total } = cycleDay(bill.periodStart, bill.periodEnd, now);
  const count = Math.max(2, total);
  const todayIndex = Math.min(count - 1, Math.max(0, day - 1));
  const byDate = new Map(days.map((d) => [d.date, d.value]));

  const series: (number | null)[] = [];
  let actualSum = 0;
  let lastActualIndex = -1;
  let lastActualKwh = 0;

  for (let i = 0; i < count; i++) {
    if (i <= todayIndex) {
      const date = addIsoDays(bill.periodStart, i);
      const reading = byDate.get(date);
      if (reading !== undefined) {
        actualSum += reading;
        series.push(actualSum);
        lastActualIndex = i;
        lastActualKwh = actualSum;
      } else {
        series.push(null);
      }
    } else {
      series.push(null);
    }
  }

  if (lastActualIndex < 0) return null;

  const prevStart = lastBill?.periodStart ?? monthBeforeIso(bill.periodStart);
  const comparisonValues: (number | null)[] = [];
  let prevSum = 0;
  let hasComparison = false;

  for (let i = 0; i < count; i++) {
    const prevDate = addIsoDays(prevStart, i);
    if (prevDate < bill.periodStart) {
      const reading = byDate.get(prevDate);
      if (reading !== undefined) {
        prevSum += reading;
        comparisonValues.push(prevSum);
        hasComparison = true;
      } else {
        comparisonValues.push(null);
      }
    } else {
      comparisonValues.push(null);
    }
  }

  const remainingSteps = count - 1 - lastActualIndex;
  const hasFan =
    forecast.method === 'context' && forecast.kwhP90 > forecast.kwhP10 && remainingSteps > 0;
  const projected: (number | null)[] = [];
  const bandPoints: LineBandPoint[] = [];

  for (let i = 0; i < count; i++) {
    if (i < lastActualIndex || remainingSteps <= 0) {
      projected.push(null);
      bandPoints.push(null);
    } else {
      const ratio = (i - lastActualIndex) / remainingSteps;
      projected.push(lastActualKwh + (forecast.kwh - lastActualKwh) * ratio);
      bandPoints.push({
        low: lastActualKwh + (forecast.kwhP10 - lastActualKwh) * ratio,
        high: lastActualKwh + (forecast.kwhP90 - lastActualKwh) * ratio,
      });
    }
  }

  return {
    series,
    projected,
    band: hasFan ? { points: bandPoints, tone: 'primary' } : undefined,
    comparison: hasComparison ? { values: comparisonValues, style: 'solid' } : undefined,
    highlightIndex: lastActualIndex,
  };
}

export type PastBillRow = {
  bill: PastBill;
  previous: PastBill | null;
  change: number | null;
};

/** Up to 12 most recent past bills: chronological for charts, newest-first rows with cycle-over-cycle deltas. */
export function pastBillsSummary(bills: readonly PastBill[]): {
  recent: PastBill[];
  rows: PastBillRow[];
  averageCost: number;
} {
  if (bills.length === 0) return { recent: [], rows: [], averageCost: 0 };
  const startIndex = Math.max(0, bills.length - MAX_PAST_BILLS);
  const recent = bills.slice(startIndex);
  const withDelta: PastBillRow[] = recent.map((bill, i) => {
    const previous = bills[startIndex + i - 1] ?? null;
    return {
      bill,
      previous,
      change: previous ? percentChange(bill.cost, previous.cost) : null,
    };
  });
  const averageCost = recent.reduce((sum, item) => sum + item.cost, 0) / recent.length;
  return {
    recent,
    rows: [...withDelta].reverse(),
    averageCost,
  };
}

export function sortDeviceForecasts(devices: readonly DeviceForecast[]): DeviceForecast[] {
  return [...devices].sort((a, b) => b.amount - a.amount);
}

/** Next 7 days kWh and VND totals across days that have a forecast. */
export function weekTotals(days: readonly DeviceForecastDay[]): { kwh: number; amount: number } {
  return days.reduce(
    (acc, day) => ({
      kwh: acc.kwh + (day.kwh ?? 0),
      amount: acc.amount + (day.amount ?? 0),
    }),
    { kwh: 0, amount: 0 },
  );
}

/** The week against usual: "up" or "down" by whole percent, or "same" within 5%. */
export function versusUsual(explain: DeviceForecastExplain): {
  dir: 'up' | 'down' | 'same';
  pct: number;
} {
  if (explain.usualKwhDay <= 0) return { dir: 'same', pct: 0 };
  const change = (explain.forecastKwhDay - explain.usualKwhDay) / explain.usualKwhDay;
  const pct = Math.round(Math.abs(change) * 100);
  return { dir: pct < 5 ? 'same' : change > 0 ? 'up' : 'down', pct };
}
