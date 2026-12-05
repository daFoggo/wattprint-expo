import { z } from 'zod';

export const notificationSettingsSchema = z.object({
  email: z.boolean(),
  anomalyEmail: z.boolean(),
  tierEmail: z.boolean(),
  weekly: z.boolean(),
  anomalyAlert: z.boolean(),
  tierAlert: z.boolean(),
});

export type NotificationPreferences = z.infer<typeof notificationSettingsSchema>;
