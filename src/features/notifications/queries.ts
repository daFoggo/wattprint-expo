import { queryOptions } from '@tanstack/react-query';

import { mockResponse } from '@/lib/mock';

import { notificationPreferences } from './mock-data';

export const notificationKeys = { preferences: () => ['notifications', 'preferences'] as const };

export const notificationQuery = () =>
  queryOptions({
    queryKey: notificationKeys.preferences(),
    queryFn: () => mockResponse(() => notificationPreferences),
    staleTime: Infinity,
    gcTime: Infinity,
  });
