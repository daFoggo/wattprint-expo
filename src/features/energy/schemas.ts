import { z } from 'zod';

import type { BaselineDay, Day } from './days';
import type { ExpectedHour, PowerPoint, PowerRange } from './expected';

const timestamp = z.iso.datetime({ offset: true });

const todayReadSchema = z.object({ kwh: z.number() });

export const overviewReadSchema = z.object({
  live: z.object({ ts: timestamp, watts: z.number() }).nullable(),
  today: todayReadSchema.nullable(),
});

const expectedPointReadSchema = z.object({
  ts: timestamp,
  p50: z.number(),
  kwh: z.number().nullable(),
});

export const expectedReadSchema = z.array(expectedPointReadSchema);

export const activityReadSchema = z.array(
  z.object({
    start: z.number().int(),
    end: z.number().int().nullable(),
    kwh: z.number(),
    device: z.uuid(),
    name: z.string(),
  }),
);

export const toActivity = (run: z.infer<typeof activityReadSchema>[number]) => ({
  ...run,
  at: run.end ?? run.start,
});

export type Activity = ReturnType<typeof toActivity>;

export const seriesPointReadSchema = z.object({
  ts: timestamp,
  avg_w: z.number(),
  min_w: z.number(),
  energy_wh: z.number(),
  coarsened: z.boolean().default(false),
});

export const statsOverviewReadSchema = overviewReadSchema.extend({
  today: todayReadSchema.extend({ typical_kwh: z.number().nullable() }).nullable(),
});

export const expectedHourReadSchema = expectedPointReadSchema.extend({
  p10: z.number(),
  p90: z.number(),
});

export const cohortReadSchema = z.object({
  cohort_key: z.string(),
  period: z.iso.date(),
  homes: z.number().int().nonnegative(),
  days: z.number().int().positive(),
  p10: z.number(),
  p33: z.number(),
  p66: z.number(),
  p90: z.number(),
  kwh: z.number().nullable(),
});

export const awayPeriodReadSchema = z.object({
  start: timestamp,
  end: timestamp,
  kind: z.literal('away').default('away'),
  confidence: z.number().min(0).max(1),
});

export type AwayPeriod = {
  start: number;
  end: number;
  kind: 'away';
  confidence: number;
};

export const toAwayPeriod = (read: z.infer<typeof awayPeriodReadSchema>): AwayPeriod => ({
  start: Date.parse(read.start),
  end: Date.parse(read.end),
  kind: read.kind,
  confidence: read.confidence,
});

export type Cohort = {
  cohortKey: string;
  period: string;
  homes: number;
  days: number;
  p10: number;
  p33: number;
  p66: number;
  p90: number;
  kwh: number | null;
};

export type StatsToday = {
  kwh: number;
  typicalKwh: number | null;
};

export const toExpectedHour = (read: z.infer<typeof expectedHourReadSchema>): ExpectedHour => ({
  ts: Date.parse(read.ts),
  p10: read.p10,
  p50: read.p50,
  p90: read.p90,
  kwh: read.kwh,
});

export const toCohort = (read: z.infer<typeof cohortReadSchema>): Cohort => ({
  cohortKey: read.cohort_key,
  period: read.period,
  homes: read.homes,
  days: read.days,
  p10: read.p10,
  p33: read.p33,
  p66: read.p66,
  p90: read.p90,
  kwh: read.kwh,
});

export type PowerSeriesData = {
  range: PowerRange;
  now: number;
  points: PowerPoint[];
  coarsened: boolean;
  averageWatts: number | null;
  usual: number[] | null;
  deltaVsUsual: number | null;
};

export type DailyStatsData = {
  now: number;
  byDay: boolean;
  days: Day[];
  baseline: BaselineDay[];
  today: StatsToday | null;
};
