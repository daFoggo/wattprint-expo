import { z } from 'zod';

export const suggestionSchema = z.object({
  id: z.string(),
  deviceId: z.string().nullable(),
  kind: z.enum(['device', 'standby']),
  label: z.string(),
  savingLow: z.number().nonnegative(),
  savingHigh: z.number().nonnegative(),
});
export type PlanSuggestion = z.infer<typeof suggestionSchema>;

const period = {
  id: z.string(),
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  saved: z.number().nonnegative(),
  target: z.number().nonnegative(),
};

const weeks = z.array(
  z.object({ days: z.array(z.object({ date: z.iso.date(), saved: z.number().nonnegative() })) }),
);

export const runningPlanSchema = z.object({
  ...period,
  weeks,
  devices: z.array(z.object({ deviceId: z.string(), saved: z.number().nonnegative() })),
});
export type RunningPlan = z.infer<typeof runningPlanSchema>;

export const planSchema = z.object({
  status: z.enum(['none', 'running', 'ended']),
  suggestions: z.array(suggestionSchema),
  running: runningPlanSchema.nullable(),
});
export type Plan = z.infer<typeof planSchema>;

export const planHistoryItemSchema = z.object({ ...period, mine: z.boolean() });
export type PlanHistoryItem = z.infer<typeof planHistoryItemSchema>;

export const planRecordSchema = planHistoryItemSchema.extend({
  weeks,
  actions: z.array(suggestionSchema).optional(),
  devices: runningPlanSchema.shape.devices.optional(),
});
export type PlanRecord = z.infer<typeof planRecordSchema>;
