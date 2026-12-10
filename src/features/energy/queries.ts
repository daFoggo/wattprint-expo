import { queryOptions } from '@tanstack/react-query';

import { fetchActivity, fetchOverview, fetchUsualDelta, fetchYesterday } from './api';

export const overviewQuery = (homeId: string) =>
  queryOptions({
    queryKey: ['energy', homeId, 'overview'] as const,
    queryFn: ({ signal }) => fetchOverview(signal),
  });

export const usualDeltaQuery = (homeId: string) =>
  queryOptions({
    queryKey: ['energy', homeId, 'usual-delta'] as const,
    queryFn: ({ signal }) => fetchUsualDelta(Date.now(), signal),
  });

export const yesterdayQuery = (homeId: string) =>
  queryOptions({
    queryKey: ['energy', homeId, 'yesterday'] as const,
    queryFn: ({ signal }) => fetchYesterday(Date.now(), signal),
  });

export const activityQuery = (homeId: string) =>
  queryOptions({
    queryKey: ['energy', homeId, 'activity'] as const,
    queryFn: ({ signal }) => fetchActivity(Date.now(), signal),
  });
