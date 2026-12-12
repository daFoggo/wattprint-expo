import { queryOptions } from '@tanstack/react-query';

import { vnDayKey } from '@/lib/format';

import { fetchActivity, fetchOverview, fetchTodayUsual } from './api';

export const overviewQuery = (homeId: string, daily = false, day = vnDayKey(Date.now())) =>
  queryOptions({
    queryKey: ['energy', homeId, 'overview', daily, day] as const,
    queryFn: ({ signal }) => fetchOverview(signal),
  });

export const todayUsualQuery = (homeId: string, day = vnDayKey(Date.now())) =>
  queryOptions({
    queryKey: ['energy', homeId, 'usual', day] as const,
    queryFn: ({ signal }) => fetchTodayUsual(Date.now(), signal),
  });

export const activityQuery = (homeId: string) =>
  queryOptions({
    queryKey: ['energy', homeId, 'activity'] as const,
    queryFn: ({ signal }) => fetchActivity(signal),
  });
