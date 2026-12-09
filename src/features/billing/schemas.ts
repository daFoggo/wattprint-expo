import { z } from 'zod';

// Backend DTOs (services/core billing schemas, openapi-energy.json); unlisted fields are dropped.
export const tierUseSchema = z.object({
  tier_no: z.number().int().min(1).max(6),
  from_kwh: z.number().nonnegative(),
  to_kwh: z.number().positive().nullable(),
  price_per_kwh: z.number().positive(),
});

export const currentBillReadSchema = z.object({
  kwh: z.number().nonnegative(),
  tier_no: z.number().int().min(1).max(6),
  tiers: z.array(tierUseSchema).length(6),
});

export const forecastReadSchema = z.object({
  kwh: z.number().nonnegative(),
  amount: z.number().nonnegative(),
  next: z.object({ tier_no: z.number().int().min(1).max(6), on: z.iso.date() }).nullable(),
});

export const pastBillReadSchema = z.object({
  period_start: z.iso.date(),
  period_end: z.iso.date(),
  kwh: z.number().nonnegative(),
  amount: z.number().nonnegative(),
});

export type Tier = { index: number; fromKwh: number; toKwh: number | null; price: number };

export type CurrentBill = {
  kwhToDate: number;
  forecastKwh: number;
  forecastCost: number;
  tier: number;
  nextTier: { index: number; date: string } | null;
  // The backend has no forecast yet (404 `forecast_unavailable`, under 7 full days): `forecastKwh`
  // is the usage so far and `forecastCost` is 0, which screens must not show.
  missingData: boolean;
  tiers: Tier[];
};

export type PastBill = { periodStart: string; periodEnd: string; kwh: number; cost: number };

export const toBill = (
  read: z.infer<typeof currentBillReadSchema>,
  forecast: z.infer<typeof forecastReadSchema> | null,
): CurrentBill => ({
  kwhToDate: read.kwh,
  forecastKwh: forecast?.kwh ?? read.kwh,
  forecastCost: forecast?.amount ?? 0,
  tier: read.tier_no,
  nextTier: forecast?.next ? { index: forecast.next.tier_no, date: forecast.next.on } : null,
  missingData: forecast === null,
  tiers: read.tiers.map((t) => ({
    index: t.tier_no,
    fromKwh: t.from_kwh,
    toKwh: t.to_kwh,
    price: t.price_per_kwh,
  })),
});

export const toPastBill = (row: z.infer<typeof pastBillReadSchema>): PastBill => ({
  periodStart: row.period_start,
  periodEnd: row.period_end,
  kwh: row.kwh,
  cost: row.amount,
});
