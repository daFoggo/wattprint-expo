import { z } from 'zod';

export const alertSchema = z.object({
  id: z.string(),
  kind: z.enum(['anomaly', 'tier', 'threshold']),
  title: z.string(),
  at: z.iso.datetime(),
  deviceId: z.string().nullable(),
  seen: z.boolean(),
  feedback: z.enum(['up', 'down']).nullable(),
});
export type Alert = z.infer<typeof alertSchema>;

export const watchSchema = z.object({
  id: z.string(),
  label: z.string(),
  status: z.enum(['active', 'broken']),
  deviceId: z.string().nullable(),
});
export type Watch = z.infer<typeof watchSchema>;

export const alertsSchema = z.object({
  alerts: z.array(alertSchema),
  watches: z.array(watchSchema),
});
export type Alerts = z.infer<typeof alertsSchema>;
