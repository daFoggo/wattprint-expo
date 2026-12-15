import { z } from 'zod';

// Backend DTOs (wattprint-fastapi openapi-energy.json); unlisted fields are dropped.
export const FULL_COVERAGE = 0.95;

export const tierUseSchema = z.object({
  tier_no: z.number().int().min(1).max(6),
  from_kwh: z.number().nonnegative(),
  to_kwh: z.number().positive().nullable(),
  price_per_kwh: z.number().positive(),
  kwh: z.number().nonnegative(),
  amount: z.number().nonnegative(),
});

export const currentBillReadSchema = z.object({
  period_start: z.iso.date(),
  period_end: z.iso.date(),
  status: z.enum(['open', 'partial', 'closed']),
  coverage: z.number().nonnegative(),
  tariff_straddle: z.boolean(),
  vat_rate: z.number().nonnegative(),
  tariff_doc: z.string().nullish(),
  kwh: z.number().nonnegative(),
  amount_before_vat: z.number().nonnegative(),
  vat_amount: z.number().nonnegative(),
  amount_total: z.number().nonnegative(),
  tier_no: z.number().int().min(1).max(6),
  tiers: z.array(tierUseSchema).min(1),
  today_kwh: z.number().nonnegative(),
  today_amount: z.number().nonnegative(),
});

export const forecastReadSchema = z.object({
  period_start: z.iso.date(),
  period_end: z.iso.date(),
  kwh: z.number().nonnegative(),
  amount: z.number().nonnegative(),
  tier_no: z.number().int().min(1).max(6),
  next: z
    .object({
      tier_no: z.number().int().min(1).max(6),
      from_kwh: z.number().nonnegative(),
      price_per_kwh: z.number().positive(),
      on: z.iso.date(),
      probability: z.number().min(0).max(1).nullable().optional().default(null),
    })
    .nullable(),
  basis_days: z.number().int().nonnegative(),
  as_of: z.iso.date(),
  method: z.enum(['context', 'weekday']),
  model_version: z.string(),
  kwh_p10: z.number().nonnegative(),
  kwh_p50: z.number().nonnegative(),
  kwh_p90: z.number().nonnegative(),
  amount_p10: z.number().nonnegative(),
  amount_p90: z.number().nonnegative(),
  change: z
    .object({
      amount: z.number(),
      parts: z.record(z.string(), z.number()),
    })
    .nullable(),
  accuracy: z
    .object({
      source: z.enum(['cycle', 'backtest']),
      error_pct: z.number().nonnegative(),
      cycles: z.number().int().nonnegative(),
    })
    .nullable(),
  simulated: z.array(z.string()),
});

export const pastBillReadSchema = z.object({
  period_start: z.iso.date(),
  period_end: z.iso.date(),
  kwh: z.number().nonnegative(),
  amount: z.number().nonnegative(),
  coverage: z.number().nonnegative(),
  tariff_straddle: z.boolean(),
});

export type Tier = { index: number; fromKwh: number; toKwh: number | null; price: number };

export type TierBreakdown = Tier & { kwh: number; amount: number };

export type RunningBill = {
  periodStart: string;
  periodEnd: string;
  status: 'open' | 'partial' | 'closed';
  coverage: number;
  tariffStraddle: boolean;
  vatRate: number;
  tariffDoc: string | null;
  kwh: number;
  amountBeforeVat: number;
  vatAmount: number;
  amountTotal: number;
  tier: number;
  tiers: TierBreakdown[];
  todayKwh: number;
  todayAmount: number;
};

export type BillForecast = {
  periodStart: string;
  periodEnd: string;
  kwh: number;
  amount: number;
  tier: number;
  next: {
    tier: number;
    fromKwh: number;
    pricePerKwh: number;
    on: string;
    probability: number | null;
  } | null;
  basisDays: number;
  asOf: string;
  method: 'context' | 'weekday';
  modelVersion: string;
  kwhP10: number;
  kwhP50: number;
  kwhP90: number;
  amountP10: number;
  amountP90: number;
  change: { amount: number; parts: Record<string, number> } | null;
  accuracy: { source: 'cycle' | 'backtest'; errorPct: number; cycles: number } | null;
  simulated: string[];
};

export type PastBill = {
  periodStart: string;
  periodEnd: string;
  month: string;
  kwh: number;
  cost: number;
  coverage: number;
  tariffStraddle: boolean;
};

export const toRunningBill = (read: z.infer<typeof currentBillReadSchema>): RunningBill => ({
  periodStart: read.period_start,
  periodEnd: read.period_end,
  status: read.status,
  coverage: read.coverage,
  tariffStraddle: read.tariff_straddle,
  vatRate: read.vat_rate,
  tariffDoc: read.tariff_doc ?? null,
  kwh: read.kwh,
  amountBeforeVat: read.amount_before_vat,
  vatAmount: read.vat_amount,
  amountTotal: read.amount_total,
  tier: read.tier_no,
  tiers: read.tiers.map((t) => ({
    index: t.tier_no,
    fromKwh: t.from_kwh,
    toKwh: t.to_kwh,
    price: t.price_per_kwh,
    kwh: t.kwh,
    amount: t.amount,
  })),
  todayKwh: read.today_kwh,
  todayAmount: read.today_amount,
});

export const toBillForecast = (read: z.infer<typeof forecastReadSchema>): BillForecast => ({
  periodStart: read.period_start,
  periodEnd: read.period_end,
  kwh: read.kwh,
  amount: read.amount,
  tier: read.tier_no,
  next: read.next
    ? {
        tier: read.next.tier_no,
        fromKwh: read.next.from_kwh,
        pricePerKwh: read.next.price_per_kwh,
        on: read.next.on,
        probability: read.next.probability ?? null,
      }
    : null,
  basisDays: read.basis_days,
  asOf: read.as_of,
  method: read.method,
  modelVersion: read.model_version,
  kwhP10: read.kwh_p10,
  kwhP50: read.kwh_p50,
  kwhP90: read.kwh_p90,
  amountP10: read.amount_p10,
  amountP90: read.amount_p90,
  change: read.change ? { amount: read.change.amount, parts: read.change.parts } : null,
  accuracy: read.accuracy
    ? {
        source: read.accuracy.source,
        errorPct: read.accuracy.error_pct,
        cycles: read.accuracy.cycles,
      }
    : null,
  simulated: read.simulated,
});

export const toPastBill = (row: z.infer<typeof pastBillReadSchema>): PastBill => ({
  periodStart: row.period_start,
  periodEnd: row.period_end,
  month: row.period_start.slice(0, 7),
  kwh: row.kwh,
  cost: row.amount,
  coverage: row.coverage,
  tariffStraddle: row.tariff_straddle,
});
