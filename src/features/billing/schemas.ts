import { z } from 'zod';

const tierIndex = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
]);

export const tierSchema = z.object({
  index: tierIndex,
  fromKwh: z.number().nonnegative(),
  toKwh: z.number().positive().nullable(),
  price: z.number().positive(),
});
export type Tier = z.infer<typeof tierSchema>;

const period = {
  periodStart: z.iso.date(),
  periodEnd: z.iso.date(),
};

export const currentBillSchema = z.object({
  ...period,
  day: z.number().int().positive(),
  days: z.number().int().positive(),
  kwhToDate: z.number().nonnegative(),
  costToDate: z.number().nonnegative(),
  forecastKwh: z.number().nonnegative(),
  forecastCost: z.number().nonnegative(),
  forecastLow: z.number().nonnegative(),
  forecastHigh: z.number().nonnegative(),
  tier: tierIndex,
  nextTier: z.object({ index: tierIndex, date: z.iso.date() }).nullable(),
  vatRate: z.number().min(0).max(1),
  previousSameDayCost: z.number().nonnegative(),
  missingData: z.boolean(),
  tiers: z.array(tierSchema).length(6),
});
export type CurrentBill = z.infer<typeof currentBillSchema>;

export const pastBillSchema = z.object({
  ...period,
  kwh: z.number().nonnegative(),
  cost: z.number().nonnegative(),
});
export type PastBill = z.infer<typeof pastBillSchema>;
