import { z } from 'zod';

export const deviceTypeSchema = z.enum([
  'ac',
  'water_heater',
  'fridge',
  'washer',
  'rice_cooker',
  'tv',
  'unknown',
]);
export type DeviceType = z.infer<typeof deviceTypeSchema>;

const CATALOG_TO_ICON: Readonly<Record<string, DeviceType>> = {
  ac: 'ac',
  water_heater: 'water_heater',
  fridge: 'fridge',
  fridge_freezer: 'fridge',
  freezer: 'fridge',
  washer: 'washer',
  washing_machine: 'washer',
  washer_dryer: 'washer',
  rice_cooker: 'rice_cooker',
  tv: 'tv',
  television: 'tv',
};

function toDeviceIconType(code: string): DeviceType {
  return CATALOG_TO_ICON[code] ?? 'unknown';
}

export const deviceSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: deviceTypeSchema,
  catalogType: z.string().optional(),
  room: z.string().nullable(),
  on: z.boolean().nullable(),
  watts: z.number().nonnegative().nullable(),
  todayKwh: z.number().nonnegative(),
  weekKwh: z.number().nonnegative().optional(),
  periodKwh: z.number().nonnegative(),
  confidence: z.enum(['high', 'medium', 'low']).nullable(),
});
export type Device = z.infer<typeof deviceSchema>;

// Kept for legacy `mock-data.ts` still imported by `now.test.tsx` and `mock-consistency.test.ts`.
export const deviceDetailSchema = deviceSchema.extend({
  dailyKwh: z.array(z.object({ date: z.iso.date(), kwh: z.number().nonnegative() })).length(30),
  power24h: z.array(z.object({ at: z.iso.datetime(), watts: z.number().nonnegative() })),
  cycles: z.array(
    z.object({ start: z.iso.datetime(), end: z.iso.datetime(), wh: z.number().nonnegative() }),
  ),
});

// Backend `Device` row of GET /energy/devices (openapi-energy.json); unlisted fields are dropped.
export const deviceReadSchema = z.object({
  id: z.string(),
  name: z.string(),
  room: z.string().nullable(),
  type: z.string(),
  on: z.boolean().nullable(),
  watts: z.number().nonnegative().nullable(),
  today_kwh: z.number().nonnegative(),
  week_kwh: z.array(z.number()).optional(),
  month_kwh: z.number().nonnegative(),
  estimate: z.object({ level: z.enum(['high', 'medium', 'low']) }).nullable(),
});

const deviceDayReadSchema = z.object({
  date: z.iso.date(),
  kwh: z.number().nonnegative(),
  peak_w: z.number().nonnegative(),
  longest_min: z.number().int().nonnegative(),
});

const powerStepReadSchema = z.object({
  ts: z.number(),
  watts: z.number().nonnegative(),
});

const cycleReadSchema = z.object({
  start: z.number(),
  end: z.number().nullable(),
  kwh: z.number().nonnegative(),
});

// Backend `DeviceDetail` of GET /energy/devices/{device_id} (openapi-energy.json).
export const deviceDetailReadSchema = deviceReadSchema.extend({
  typical_w: z.number().nullable(),
  tip: z.string().nullable(),
  avg_on_w: z.number().nonnegative(),
  peak_w: z.number().nonnegative(),
  home_share: z.number().nonnegative(),
  days: z.array(deviceDayReadSchema),
  power: z.array(powerStepReadSchema),
  cycles: z.array(cycleReadSchema),
});

export type DeviceDay = {
  date: string;
  kwh: number;
  peakW: number;
  longestMin: number;
};

export type PowerStep = {
  ts: number;
  watts: number;
};

export type DeviceCycle = {
  start: number;
  end: number | null;
  kwh: number;
};

export type DeviceDetail = Device & {
  catalogType: string;
  typicalW: number | null;
  tip: string | null;
  avgOnW: number;
  peakW: number;
  homeShare: number;
  days: DeviceDay[];
  power: PowerStep[];
  cycles: DeviceCycle[];
};

// Plain inputs for the device forecast and tip cards.
export type DeviceForecastDay = {
  date: string;
  kwh: number | null;
  kwhP10: number | null;
  kwhP90: number | null;
  amount: number | null;
};

export type DeviceForecastFactor = {
  key: 'temperature' | 'humidity' | 'sun' | 'rain' | 'calendar' | 'occupancy' | 'trend' | 'other';
  kwhDay: number;
  now: number | null;
  before: number | null;
};

export type DeviceForecastExplain = {
  usualKwhDay: number;
  forecastKwhDay: number;
  explainable: boolean;
  factors: DeviceForecastFactor[];
  busiest: DeviceForecastDay | null;
};

export type DeviceForecastAdvice = {
  key: 'fewer_runs' | 'heater_setpoint' | 'heater_earlier_off' | 'kettle_fill' | 'fridge_check';
  savedKwh: number;
  savedAmount: number;
  avoidsTier: number | null;
  params: Record<string, number>;
};

export type DeviceForecast = {
  simulated: boolean;
  method: 'model' | 'weekday';
  confidence: 'high' | 'medium' | 'low';
  nextDays: DeviceForecastDay[];
  kwh: number;
  kwhP10: number | null;
  kwhP90: number | null;
  amount: number;
  explain: DeviceForecastExplain | null;
};

export const toDevice = (read: z.infer<typeof deviceReadSchema>): Device => ({
  id: read.id,
  name: read.name,
  type: toDeviceIconType(read.type),
  catalogType: read.type,
  room: read.room,
  on: read.on,
  watts: read.watts,
  todayKwh: read.today_kwh,
  ...(read.week_kwh && { weekKwh: read.week_kwh.reduce((sum, kwh) => sum + kwh, 0) }),
  // Calendar month (`month_kwh`), not the bill cycle that starts on `billing_cycle_day`: never add it to bill money.
  periodKwh: read.month_kwh,
  confidence: read.estimate?.level ?? null,
});

export const toDeviceDetail = (read: z.infer<typeof deviceDetailReadSchema>): DeviceDetail => ({
  ...toDevice(read),
  catalogType: read.type,
  typicalW: read.typical_w,
  tip: read.tip,
  avgOnW: read.avg_on_w,
  peakW: read.peak_w,
  homeShare: read.home_share,
  days: read.days.map((day) => ({
    date: day.date,
    kwh: day.kwh,
    peakW: day.peak_w,
    longestMin: day.longest_min,
  })),
  power: read.power.map((step) => ({ ts: step.ts, watts: step.watts })),
  cycles: read.cycles.map((cycle) => ({ start: cycle.start, end: cycle.end, kwh: cycle.kwh })),
});
