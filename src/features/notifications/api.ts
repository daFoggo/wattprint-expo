import { apiClient } from '@/lib/session';

import {
  notificationPreferencesSchema,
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

export const patchNotificationPreferences = (
  patch: NotificationPreferencesPatch,
): Promise<NotificationPreferences> =>
  apiClient.request('/users/me/preferences', {
    method: 'PATCH',
    body: patch,
    schema: notificationPreferencesSchema,
  });
