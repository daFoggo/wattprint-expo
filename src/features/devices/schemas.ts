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

export const deviceSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: deviceTypeSchema,
  room: z.string().nullable(),
  on: z.boolean().nullable(),
  watts: z.number().nonnegative().nullable(),
  todayKwh: z.number().nonnegative(),
  periodKwh: z.number().nonnegative(),
  confidence: z.enum(['high', 'medium', 'low']).nullable(),
});
export type Device = z.infer<typeof deviceSchema>;

export const deviceDetailSchema = deviceSchema.extend({
  dailyKwh: z.array(z.object({ date: z.iso.date(), kwh: z.number().nonnegative() })).length(30),
  power24h: z.array(z.object({ at: z.iso.datetime(), watts: z.number().nonnegative() })),
  cycles: z.array(
    z.object({ start: z.iso.datetime(), end: z.iso.datetime(), wh: z.number().nonnegative() }),
  ),
});
export type DeviceDetail = z.infer<typeof deviceDetailSchema>;

// Backend `Device` row of GET /energy/devices (openapi-energy.json); unlisted fields are dropped.
// `type` is a catalog code (cat_device_type) wider than the icons the app has: those become `unknown`.
export const deviceReadSchema = z.object({
  id: z.string(),
  name: z.string(),
  room: z.string().nullable(),
  type: deviceTypeSchema.catch('unknown'),
  on: z.boolean().nullable(),
  watts: z.number().nonnegative().nullable(),
  today_kwh: z.number().nonnegative(),
  month_kwh: z.number().nonnegative(),
  estimate: z.object({ level: z.enum(['high', 'medium', 'low']) }).nullable(),
});

export const toDevice = (read: z.infer<typeof deviceReadSchema>): Device => ({
  id: read.id,
  name: read.name,
  type: read.type,
  room: read.room,
  on: read.on,
  watts: read.watts,
  todayKwh: read.today_kwh,
  // Calendar month (`month_kwh`), not the bill cycle that starts on `billing_cycle_day`: never add it to bill money.
  periodKwh: read.month_kwh,
  confidence: read.estimate?.level ?? null,
});
