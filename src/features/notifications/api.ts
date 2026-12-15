import { z } from 'zod';

import { apiClient } from '@/lib/auth/session';

import {
  inboxSchema,
  notificationPreferencesSchema,
  toNotificationPreferencesPatchBody,
  type NotificationPreferences,
  type NotificationPreferencesPatch,
} from './schemas';

export const fetchNotificationPreferences = (
  signal?: AbortSignal,
): Promise<NotificationPreferences> =>
  apiClient.request('/users/me/preferences', {
    schema: notificationPreferencesSchema,
    signal,
  });

export const fetchInbox = (signal?: AbortSignal) =>
  apiClient.request('/notifications', { schema: inboxSchema, signal });

export const markInboxRead = (id?: string) =>
  apiClient.request(
    id ? `/notifications/${encodeURIComponent(id)}/read` : '/notifications/read-all',
    {
      method: 'POST',
      schema: z.undefined(),
    },
  );

export const patchNotificationPreferences = (
  patch: NotificationPreferencesPatch,
): Promise<NotificationPreferences> =>
  apiClient.request('/users/me/preferences', {
    method: 'PATCH',
    body: toNotificationPreferencesPatchBody(patch),
    schema: notificationPreferencesSchema,
  });
