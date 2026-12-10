import { z } from 'zod';

// Backend DTOs (wattprint-fastapi openapi-energy.json); unlisted fields are dropped.
export const FULL_COVERAGE = 0.95;

export const DEVICE_FACTORS = [
  'temperature',
  'humidity',
  'sun',
  'rain',
  'calendar',
  'occupancy',
  'trend',
  'other',
] as const;
export type DeviceFactorKey = (typeof DEVICE_FACTORS)[number];

export const DEVICE_ADVICE_KEYS = [
  'fewer_runs',
  'heater_setpoint',
  'heater_earlier_off',
  'kettle_fill',
  'fridge_check',
] as const;
export type DeviceAdviceKey = (typeof DEVICE_ADVICE_KEYS)[number];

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

const deviceDayReadSchema = z.object({
  date: z.iso.date(),
  kwh: z.number().nonnegative().nullable(),
  kwh_p10: z.number().nonnegative().nullable(),
  kwh_p90: z.number().nonnegative().nullable(),
  amount: z.number().nonnegative().nullable(),
});

const deviceFactorReadSchema = z.object({
  key: z.string(),
  kwh_day: z.number(),
  amount: z.number(),
  now: z.number().nullable(),
  before: z.number().nullable(),
  recent_temp: z.number().nullable(),
  usual_temp: z.number().nullable(),
});

const deviceAdviceReadSchema = z.object({
  key: z.string(),
  saved_kwh: z.number().nonnegative(),
  saved_amount: z.number().nonnegative(),
  avoids_tier: z.number().int().min(1).max(6).nullable(),
  params: z.record(z.string(), z.number()),
});

export const deviceForecastsReadSchema = z.object({
  period_end: z.iso.date(),
  as_of: z.iso.date(),
  devices: z.array(
    z.object({
      device_id: z.string(),
      name: z.string(),
      type: z.string(),
      simulated: z.boolean(),
      method: z.enum(['model', 'weekday']),
      confidence: z.enum(['high', 'medium', 'low']),
      error_pct: z.number().nullable(),
      backtest_days: z.number().int().nonnegative(),
      next_days: z.array(deviceDayReadSchema),
      kwh: z.number().nonnegative(),
      kwh_p10: z.number().nonnegative().nullable(),
      kwh_p90: z.number().nonnegative().nullable(),
      amount: z.number().nonnegative(),
      explain: z
        .object({
          usual_kwh_day: z.number().nonnegative(),
          forecast_kwh_day: z.number().nonnegative(),
          explainable: z.boolean(),
          factors: z.array(deviceFactorReadSchema),
          busiest: deviceDayReadSchema.nullable(),
        })
        .nullable(),
      advice: z.array(deviceAdviceReadSchema),
    }),
  ),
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

export type DeviceForecastDay = {
  date: string;
  kwh: number | null;
  kwhP10: number | null;
  kwhP90: number | null;
  amount: number | null;
};

export type DeviceForecastFactor = {
  key: DeviceFactorKey;
  kwhDay: number;
  amount: number;
  now: number | null;
  before: number | null;
  recentTemp: number | null;
  usualTemp: number | null;
};

export type DeviceForecastAdvice = {
  key: DeviceAdviceKey;
  savedKwh: number;
  savedAmount: number;
  avoidsTier: number | null;
  params: Record<string, number>;
};

export type DeviceForecastExplain = {
  usualKwhDay: number;
  forecastKwhDay: number;
  explainable: boolean;
  factors: DeviceForecastFactor[];
  busiest: DeviceForecastDay | null;
};

export type DeviceForecast = {
  deviceId: string;
  name: string;
  type: string;
  simulated: boolean;
  method: 'model' | 'weekday';
  confidence: 'high' | 'medium' | 'low';
  errorPct: number | null;
  backtestDays: number;
  nextDays: DeviceForecastDay[];
  kwh: number;
  kwhP10: number | null;
  kwhP90: number | null;
  amount: number;
  explain: DeviceForecastExplain | null;
  advice: DeviceForecastAdvice[];
};

export type DeviceForecasts = {
  periodEnd: string;
  asOf: string;
  devices: DeviceForecast[];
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

const toDeviceDay = (day: z.infer<typeof deviceDayReadSchema>): DeviceForecastDay => ({
  date: day.date,
  kwh: day.kwh,
  kwhP10: day.kwh_p10,
  kwhP90: day.kwh_p90,
  amount: day.amount,
});

const deviceFactorKey = z.enum(DEVICE_FACTORS);
const deviceAdviceKey = z.enum(DEVICE_ADVICE_KEYS);

export const toDeviceForecasts = (
  read: z.infer<typeof deviceForecastsReadSchema>,
): DeviceForecasts => ({
  periodEnd: read.period_end,
  asOf: read.as_of,
  devices: read.devices.map((d) => ({
    deviceId: d.device_id,
    name: d.name,
    type: d.type,
    simulated: d.simulated,
    method: d.method,
    confidence: d.confidence,
    errorPct: d.error_pct,
    backtestDays: d.backtest_days,
    nextDays: d.next_days.map(toDeviceDay),
    kwh: d.kwh,
    kwhP10: d.kwh_p10,
    kwhP90: d.kwh_p90,
    amount: d.amount,
    explain: d.explain
      ? {
          usualKwhDay: d.explain.usual_kwh_day,
          forecastKwhDay: d.explain.forecast_kwh_day,
          explainable: d.explain.explainable,
          factors: d.explain.factors.flatMap((f) => {
            const key = deviceFactorKey.safeParse(f.key);
            if (!key.success) return [];
            return [
              {
                key: key.data,
                kwhDay: f.kwh_day,
                amount: f.amount,
                now: f.now,
                before: f.before,
                recentTemp: f.recent_temp,
                usualTemp: f.usual_temp,
              },
            ];
          }),
          busiest: d.explain.busiest ? toDeviceDay(d.explain.busiest) : null,
        }
      : null,
    advice: d.advice.flatMap((a) => {
      const key = deviceAdviceKey.safeParse(a.key);
      if (!key.success) return [];
      return [
        {
          key: key.data,
          savedKwh: a.saved_kwh,
          savedAmount: a.saved_amount,
          avoidsTier: a.avoids_tier,
          params: a.params,
        },
      ];
    }),
  })),
});
