import { z } from 'zod';

export const notificationPreferencesSchema = z
  .object({
    notify_anomaly: z.boolean(),
    notify_tier: z.boolean(),
    weekly_summary: z.boolean(),
  })
  .transform(({ notify_anomaly, notify_tier, weekly_summary }) => ({
    notifyAnomaly: notify_anomaly,
    notifyTier: notify_tier,
    weeklySummary: weekly_summary,
  }));

export type NotificationPreferences = z.output<typeof notificationPreferencesSchema>;
export type NotificationPreferencesPatch = Partial<NotificationPreferences>;

export function toNotificationPreferencesPatchBody(patch: NotificationPreferencesPatch) {
  return {
    ...(patch.notifyAnomaly !== undefined ? { notify_anomaly: patch.notifyAnomaly } : {}),
    ...(patch.notifyTier !== undefined ? { notify_tier: patch.notifyTier } : {}),
    ...(patch.weeklySummary !== undefined ? { weekly_summary: patch.weeklySummary } : {}),
  };
}

const dateTime = z.iso.datetime({ offset: true });

export const inboxSchema = z.array(
  z
    .object({
      id: z.uuid(),
      kind: z.string(),
      channel: z.string(),
      status: z.string(),
      title: z.string(),
      body: z.string(),
      target: z.string().nullable(),
      conversation_id: z.uuid().nullish().default(null),
      created_at: dateTime,
      sent_at: dateTime.nullable(),
      read_at: dateTime.nullable(),
    })
    .transform(({ conversation_id, created_at, sent_at, read_at, ...rest }) => ({
      ...rest,
      conversationId: conversation_id ?? null,
      createdAt: created_at,
      sentAt: sent_at,
      readAt: read_at,
    })),
);

export type InboxNotification = z.output<typeof inboxSchema>[number];
