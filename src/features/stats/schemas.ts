import { z } from 'zod';

import type { ExpectedHour } from './expected';

// Backend DTOs (wattprint-fastapi/docs/course/soa/api/openapi-energy.json); unlisted fields are dropped.
const instantSchema = z.iso.datetime({ offset: true });

export const seriesPointReadSchema = z.object({
  ts: instantSchema,
  avg_w: z.number(),
  min_w: z.number(),
  energy_wh: z.number(),
  coarsened: z.boolean().default(false),
});

export const overviewReadSchema = z.object({
  live: z.object({ ts: instantSchema, watts: z.number() }).nullable(),
  today: z.object({ kwh: z.number(), typical_kwh: z.number().nullable() }).nullable(),
});

export const expectedHourReadSchema = z.object({
  ts: instantSchema,
  p10: z.number(),
  p50: z.number(),
  p90: z.number(),
  kwh: z.number().nullable(),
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

export const statsDeviceReadSchema = z.object({
  id: z.string(),
  name: z.string(),
  room: z.string().nullable(),
  type: z.string(),
  month_kwh: z.number().nonnegative(),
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
