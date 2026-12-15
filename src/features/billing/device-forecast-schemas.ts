import { z } from 'zod';

import {
  DEVICE_ADVICE_KEYS,
  DEVICE_FACTORS,
  type DeviceAdviceKey,
  type DeviceFactorKey,
  type DeviceForecastAdvice,
  type DeviceForecastBase,
  type DeviceForecastDay,
  type DeviceForecastExplainBase,
  type DeviceForecastFactorBase,
} from '@/lib/domain/device-forecast';

export type { DeviceAdviceKey, DeviceFactorKey, DeviceForecastAdvice, DeviceForecastDay };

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

const deviceForecastReadSchema = z.object({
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
});

export const deviceForecastsReadSchema = z.object({
  period_end: z.iso.date(),
  as_of: z.iso.date(),
  devices: z.array(deviceForecastReadSchema),
});

export type DeviceForecastFactor = DeviceForecastFactorBase & {
  amount: number;
  recentTemp: number | null;
  usualTemp: number | null;
};

export type DeviceForecastExplain = DeviceForecastExplainBase<DeviceForecastFactor>;

export type DeviceForecast = DeviceForecastBase<DeviceForecastFactor> & {
  deviceId: string;
  name: string;
  type: string;
  errorPct: number | null;
  backtestDays: number;
  advice: DeviceForecastAdvice[];
};

export type DeviceForecasts = {
  periodEnd: string;
  asOf: string;
  devices: DeviceForecast[];
};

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
