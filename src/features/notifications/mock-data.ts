import { notificationSettingsSchema } from './schemas';

export const notificationPreferences = notificationSettingsSchema.parse({
  email: false,
  anomalyEmail: true,
  tierEmail: true,
  weekly: false,
  anomalyAlert: true,
  tierAlert: true,
});
