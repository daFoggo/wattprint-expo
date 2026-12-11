import { queryOptions } from '@tanstack/react-query';

import { fetchInbox, fetchNotificationPreferences } from './api';

export const notificationKeys = {
  preferences: () => ['notifications', 'preferences'] as const,
  inbox: () => ['notifications', 'inbox'] as const,
};

export const notificationQuery = () =>
  queryOptions({
    queryKey: notificationKeys.preferences(),
    queryFn: ({ signal }) => fetchNotificationPreferences(signal),
  });

export const inboxQuery = (enabled: boolean) =>
  queryOptions({
    queryKey: notificationKeys.inbox(),
    queryFn: ({ signal }) => fetchInbox(signal),
    enabled,
  });
