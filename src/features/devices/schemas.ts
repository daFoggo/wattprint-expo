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
  confidence: z.enum(['high', 'medium', 'low']),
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
