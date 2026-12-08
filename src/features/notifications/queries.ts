import { queryOptions } from '@tanstack/react-query';

import { fetchNotificationPreferences } from './api';

export const notificationKeys = { preferences: () => ['notifications', 'preferences'] as const };

export const notificationQuery = () =>
  queryOptions({
    queryKey: notificationKeys.preferences(),
    queryFn: ({ signal }) => fetchNotificationPreferences(signal),
  });
