import { z } from 'zod';

const amount = z.number().nonnegative();
const actionSchema = z.object({
  device_id: z.uuid().nullable(),
  key: z.enum([
    'fewer_runs',
    'kettle_fill',
    'fridge_check',
    'heater_setpoint',
    'heater_earlier_off',
    'always_on',
  ]),
  label: z.string().trim().min(1).max(200),
  kwh: amount,
  amount,
  baseline: amount.nullable(),
  watts: amount.nullable(),
});

export const planCreateSchema = z.object({
  start_on: z.iso.date(),
  actions: z.array(actionSchema).min(1).max(3),
});

const dateTime = z.iso.datetime({ offset: true });
const daySchema = z.object({
  date: z.iso.date(),
  expected: z.number(),
  actual: z.number(),
  devices: z.record(z.uuid(), z.object({ expected: z.number(), actual: z.number() })).default({}),
  away: z.boolean().default(false).catch(false),
});

export const planReadSchema = z.object({
  id: z.uuid(),
  start_on: z.iso.date(),
  end_on: z.iso.date(),
  model_version: z.string(),
  sigma: z.number().nullable(),
  bias: z.number(),
  forecast_kwh: z.number(),
  actions: z.array(actionSchema),
  days: z.array(daySchema),
  status: z.enum(['active', 'stopped']),
  created_at: dateTime,
});

export const planRecordReadSchema = planReadSchema.extend({
  stopped_at: dateTime.nullable(),
  mine: z.boolean(),
});

export const planBasisReadSchema = z.object({
  model_version: z.string(),
  sigma: z.number().nullable(),
  bias: z.number(),
  earliest_start: z.iso.date(),
  period_end: z.iso.date(),
});

export const toPlan = (read: z.infer<typeof planReadSchema>) => ({
  id: read.id,
  startOn: read.start_on,
  endOn: read.end_on,
  modelVersion: read.model_version,
  sigma: read.sigma,
  forecastKwh: read.forecast_kwh,
  actions: read.actions.map(({ device_id, ...action }) => ({ ...action, deviceId: device_id })),
  days: read.days as PlanDay[],
  status: read.status,
});

export const toPlanRecord = (read: z.infer<typeof planRecordReadSchema>) => ({
  ...toPlan(read),
  stoppedAt: read.stopped_at,
  mine: read.mine,
});

export const toPlanBasis = (read: z.infer<typeof planBasisReadSchema>) => ({
  earliestStart: read.earliest_start,
  periodEnd: read.period_end,
  sigma: read.sigma,
  modelVersion: read.model_version,
});

export type Plan = ReturnType<typeof toPlan>;
export type PlanRecord = ReturnType<typeof toPlanRecord>;
export type PlanBasis = ReturnType<typeof toPlanBasis>;
export type PlanDay = Omit<z.infer<typeof daySchema>, 'away'> & { away?: boolean };
export type PlanCreate = z.infer<typeof planCreateSchema>;
export type PlanActionInput = z.infer<typeof actionSchema>;
