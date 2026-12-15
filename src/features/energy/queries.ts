import { queryOptions } from '@tanstack/react-query';

import { vnDayKey } from '@/lib/format';

import {
  fetchActivity,
  fetchOverview,
  fetchTodayUsual,
  fetchCohort,
  fetchDailyStats,
  fetchPowerSeries,
} from './api';

import type { PowerRange } from './expected';

export const energyKeys = {
  all: ['energy'] as const,
  home: (homeId: string) => [...energyKeys.all, homeId] as const,
  overview: (homeId: string, daily: boolean, day: string) =>
    [...energyKeys.home(homeId), 'overview', daily, day] as const,
  usual: (homeId: string, day: string) => [...energyKeys.home(homeId), 'usual', day] as const,
  activity: (homeId: string) => [...energyKeys.home(homeId), 'activity'] as const,
  power: (homeId: string, range: PowerRange) =>
    [...energyKeys.home(homeId), 'power', range] as const,
  powerRanges: (homeId: string) => [...energyKeys.home(homeId), 'power-ranges'] as const,
  daily: (homeId: string, byDay: boolean) => [...energyKeys.home(homeId), 'daily', byDay] as const,
  cohort: (homeId: string) => [...energyKeys.home(homeId), 'cohort'] as const,
};

// Partition by granularity and Vietnam day so permission changes and midnight refresh cached readings.
export const overviewQuery = (homeId: string, daily = false, day = vnDayKey(Date.now())) =>
  queryOptions({
    queryKey: energyKeys.overview(homeId, daily, day),
    queryFn: ({ signal }) => fetchOverview(signal),
  });

export const todayUsualQuery = (homeId: string, day = vnDayKey(Date.now())) =>
  queryOptions({
    queryKey: energyKeys.usual(homeId, day),
    queryFn: ({ signal }) => fetchTodayUsual(Date.now(), signal),
  });

export const activityQuery = (homeId: string) =>
  queryOptions({
    queryKey: energyKeys.activity(homeId),
    queryFn: ({ signal }) => fetchActivity(signal),
  });

export const powerSeriesQuery = (homeId: string, range: PowerRange) =>
  queryOptions({
    queryKey: energyKeys.power(homeId, range),
    queryFn: ({ signal }) => fetchPowerSeries(range, Date.now(), signal),
  });

export const powerRangesQuery = (homeId: string) =>
  queryOptions({
    queryKey: energyKeys.powerRanges(homeId),
    queryFn: async ({ signal }) => {
      const now = Date.now();
      const [day, week, month, quarter] = await Promise.all([
        fetchPowerSeries('day', now, signal),
        fetchPowerSeries('week', now, signal),
        fetchPowerSeries('month', now, signal),
        fetchPowerSeries('quarter', now, signal),
      ]);
      return { day, week, month, quarter };
    },
  });

export const dailyStatsQuery = (homeId: string, byDay: boolean) =>
  queryOptions({
    queryKey: energyKeys.daily(homeId, byDay),
    queryFn: ({ signal }) => fetchDailyStats(byDay, Date.now(), signal),
  });

export const cohortQuery = (homeId: string) =>
  queryOptions({
    queryKey: energyKeys.cohort(homeId),
    queryFn: ({ signal }) => fetchCohort(signal),
  });
