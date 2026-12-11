import type { PowerSeriesData } from '@/features/stats/api';
import {
  dateStart,
  DAY,
  HOUR,
  type BaselineDay,
  type CycleComparison,
  type DailyTrendData,
  type PeriodPair,
} from '@/features/stats/days';
import type { PowerPoint, PowerRange } from '@/features/stats/expected';
import type { RoomCategory } from '@/features/stats/rooms';
import type { Cohort } from '@/features/stats/schemas';
import { vnDayKey } from '@/lib/format';

// Plausible constants for a Vietnamese household (~8–9.5 kWh/day, ~2,700 đ/kWh).
// Used only inside PreviewState; never written to query caches or mixed with real data.
export const SAMPLE_PRICE_PER_KWH = 2_700;

const SAMPLE_END_DATE = '2026-11-15';
const SAMPLE_END_MS = dateStart(SAMPLE_END_DATE);
const SAMPLE_NOW = SAMPLE_END_MS + 23 * HOUR;

const dayOffset = (offset: number) => vnDayKey(SAMPLE_END_MS + offset * DAY);

export const SAMPLE_COHORT: Cohort & { kwh: number } = {
  cohortKey: 'sample',
  period: SAMPLE_END_DATE,
  homes: 42,
  days: 30,
  p10: 150,
  p33: 210,
  p66: 290,
  p90: 380,
  kwh: 225,
};

const STANDBY_WATTS_PATTERN = [
  112, 118, 108, 115, 122, 114, 110, 119, 116, 105, 115, 124, 113, 117, 111, 120, 115, 109, 126,
  114, 118, 112, 115, 121, 107, 116, 119, 113, 115, 117,
] as const;

export const SAMPLE_STANDBY: { watts: number; days: readonly BaselineDay[]; price: number } = {
  watts: 115,
  price: SAMPLE_PRICE_PER_KWH,
  days: STANDBY_WATTS_PATTERN.map((watts, index) => ({
    date: dayOffset(index - (STANDBY_WATTS_PATTERN.length - 1)),
    watts,
  })),
};

const DAILY_KWH_PATTERN = [
  8.4, 9.1, 7.8, 8.9, 10.2, 9.6, 8.1, 8.7, 9.4, 7.6, 8.8, 10.5, 9.8, 8.3, 9.0, 8.5, 9.3, 10.8, 9.9,
  7.9, 8.6, 9.2, 8.4, 10.1, 11.0, 9.5, 8.2, 8.9, 9.3, 8.7,
] as const;

const sampleTrendDays = DAILY_KWH_PATTERN.map((value, index) => ({
  date: dayOffset(index - (DAILY_KWH_PATTERN.length - 1)),
  value,
}));

export const SAMPLE_USAGE_TREND: DailyTrendData = {
  days: sampleTrendDays,
  total: sampleTrendDays.reduce((sum, d) => sum + d.value, 0),
  previousTotal: 288,
};

export const SAMPLE_USAGE_WEEKS: readonly PeriodPair[] = [
  { first: dayOffset(-27), last: dayOffset(-21), current: 62.4, previous: 66.0 },
  { first: dayOffset(-20), last: dayOffset(-14), current: 64.8, previous: 67.5 },
  { first: dayOffset(-13), last: dayOffset(-7), current: 60.2, previous: 64.2 },
  { first: dayOffset(-6), last: dayOffset(0), current: 63.1, previous: 66.8 },
];

const CYCLE_CURRENT_DAILY = [
  8.5, 9.2, 8.1, 8.8, 9.6, 10.1, 8.4, 8.9, 9.3, 8.6, 9.4, 8.2, 9.0, 9.5, 8.7,
] as const;
const CYCLE_PREV_DAILY = [
  9.3, 9.8, 9.0, 9.5, 10.2, 10.6, 9.2, 9.7, 10.0, 9.4, 10.1, 9.1, 9.8, 10.3, 9.5,
] as const;

function cumulative(values: readonly number[]): number[] {
  let total = 0;
  return values.map((v) => {
    total += v;
    return Number(total.toFixed(1));
  });
}

const sampleCycleCurrent = cumulative(CYCLE_CURRENT_DAILY);
const sampleCyclePrevious = cumulative(CYCLE_PREV_DAILY);

export const SAMPLE_USAGE_CYCLE: CycleComparison = {
  dates: CYCLE_CURRENT_DAILY.map((_, index) => dayOffset(index - (CYCLE_CURRENT_DAILY.length - 1))),
  current: sampleCycleCurrent,
  previous: sampleCyclePrevious,
  changeRatio: -0.08,
};

const DAY_WATTS = [140, 130, 155, 290, 340, 460, 430, 390, 560, 740, 620, 360] as const;
const DAY_USUAL = [150, 145, 165, 310, 365, 480, 450, 420, 590, 780, 660, 390] as const;

const dayPoints: PowerPoint[] = DAY_WATTS.map((watts, index) => ({
  ts: SAMPLE_END_MS + (index * 2 + 1) * HOUR,
  watts,
}));

const RANGE_WATTS = [340, 390, 360, 420, 380, 410, 350, 395, 430, 370, 405, 375] as const;

function buildRangeSeries(range: Exclude<PowerRange, 'day'>, spanDays: number): PowerSeriesData {
  const stepMs = Math.round((spanDays * DAY) / (RANGE_WATTS.length - 1));
  const start = SAMPLE_NOW - spanDays * DAY;
  const points: PowerPoint[] = RANGE_WATTS.map((watts, index) => ({
    ts: start + index * stepMs,
    watts,
  }));
  const averageWatts = points.reduce((sum, p) => sum + p.watts, 0) / points.length;
  return {
    range,
    now: SAMPLE_NOW,
    points,
    coarsened: false,
    averageWatts,
    usual: null,
    band: null,
    deltaVsUsual: null,
  };
}

export const SAMPLE_POWER_SERIES: Record<PowerRange, PowerSeriesData> = {
  day: {
    range: 'day',
    now: SAMPLE_NOW,
    points: dayPoints,
    coarsened: false,
    averageWatts: DAY_WATTS.reduce((sum, w) => sum + w, 0) / DAY_WATTS.length,
    usual: [...DAY_USUAL],
    band: DAY_USUAL.map((w) => ({ low: Math.round(w * 0.78), high: Math.round(w * 1.22) })),
    deltaVsUsual: -0.06,
  },
  week: buildRangeSeries('week', 7),
  month: buildRangeSeries('month', 30),
  quarter: buildRangeSeries('quarter', 90),
};

export function sampleRoomSpending(labels: {
  bedroom: string;
  livingRoom: string;
  kitchen: string;
}): { byRoom: boolean; categories: RoomCategory[]; totalAmount: number } {
  const categories: RoomCategory[] = [
    {
      id: 'sample-bedroom',
      label: labels.bedroom,
      value: 310_000,
      forecastRemaining: 140_000,
      children: [
        { id: 'sample-bedroom-1', label: '', value: 240_000, forecastRemaining: 110_000 },
        { id: 'sample-bedroom-2', label: '', value: 70_000, forecastRemaining: 30_000 },
      ],
    },
    {
      id: 'sample-living',
      label: labels.livingRoom,
      value: 210_000,
      forecastRemaining: 90_000,
      children: [
        { id: 'sample-living-1', label: '', value: 145_000, forecastRemaining: 60_000 },
        { id: 'sample-living-2', label: '', value: 65_000, forecastRemaining: 30_000 },
      ],
    },
    {
      id: 'sample-kitchen',
      label: labels.kitchen,
      value: 160_000,
      forecastRemaining: 70_000,
      deviceType: 'fridge',
    },
  ];
  return { byRoom: true, categories, totalAmount: 680_000 };
}
