import { z } from 'zod';

export const notificationPreferencesSchema = z.object({
  notify_anomaly: z.boolean(),
  notify_tier: z.boolean(),
  weekly_summary: z.boolean(),
});

export type NotificationPreferences = z.infer<typeof notificationPreferencesSchema>;
export type NotificationPreferencesPatch = Partial<NotificationPreferences>;
