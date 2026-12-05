import { z } from 'zod';

export const energyRangeSchema = z.enum(['day', 'week', 'month', 'quarter']);
export type EnergyRange = z.infer<typeof energyRangeSchema>;

const point = z.object({ at: z.iso.datetime(), kwh: z.number().nonnegative() });

export const seriesSchema = z.object({
  points: z.array(point),
  previous: z.array(point),
  totalKwh: z.number().nonnegative(),
  previousKwh: z.number().nonnegative(),
});
export type EnergySeries = z.infer<typeof seriesSchema>;

export const peersSchema = z.object({
  deltaPct: z.number(),
  percentile: z.number().min(0).max(100),
  groupSize: z.number().int().nonnegative(),
  medianKwh: z.number().nonnegative(),
});
export type Peers = z.infer<typeof peersSchema>;

export const standbySchema = z.object({
  watts: z.number().nonnegative(),
  daily: z.array(z.object({ date: z.iso.date(), kwh: z.number().nonnegative() })),
});
export type Standby = z.infer<typeof standbySchema>;
