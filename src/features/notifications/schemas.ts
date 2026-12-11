import { z } from 'zod';

export const notificationPreferencesSchema = z.object({
  notify_anomaly: z.boolean(),
  notify_tier: z.boolean(),
  weekly_summary: z.boolean(),
});

export type NotificationPreferences = z.infer<typeof notificationPreferencesSchema>;
export type NotificationPreferencesPatch = Partial<NotificationPreferences>;

const dateTime = z.iso.datetime({ offset: true });

export const inboxSchema = z.array(
  z.object({
    id: z.uuid(),
    kind: z.string(),
    channel: z.string(),
    status: z.string(),
    title: z.string(),
    body: z.string(),
    target: z.string().nullable(),
    created_at: dateTime,
    sent_at: dateTime.nullable(),
    read_at: dateTime.nullable(),
  }),
);

export type InboxNotification = z.infer<typeof inboxSchema>[number];
