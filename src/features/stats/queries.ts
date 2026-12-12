import { queryOptions } from '@tanstack/react-query';

import { fetchCohort, fetchDailyStats, fetchPowerSeries, fetchRoomDevices } from './api';
import type { PowerRange } from './expected';

export const statsKeys = {
  all: ['stats'] as const,
  power: (homeId: string, range: PowerRange) => ['stats', 'power', homeId, range] as const,
  powerRanges: (homeId: string) => ['stats', 'power-ranges', homeId] as const,
  daily: (byDay: boolean) => ['stats', 'daily', byDay] as const,
  cohort: ['stats', 'cohort'] as const,
  roomDevices: ['stats', 'room-devices'] as const,
};

export const powerSeriesQuery = (homeId: string, range: PowerRange) =>
  queryOptions({
    queryKey: statsKeys.power(homeId, range),
    queryFn: ({ signal }) => fetchPowerSeries(range, Date.now(), signal),
  });

export const powerRangesQuery = (homeId: string) =>
  queryOptions({
    queryKey: statsKeys.powerRanges(homeId),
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

export const dailyStatsQuery = (byDay: boolean) =>
  queryOptions({
    queryKey: statsKeys.daily(byDay),
    queryFn: ({ signal }) => fetchDailyStats(byDay, Date.now(), signal),
  });

export const cohortQuery = () =>
  queryOptions({
    queryKey: statsKeys.cohort,
    queryFn: ({ signal }) => fetchCohort(signal),
  });

export const roomDevicesQuery = () =>
  queryOptions({
    queryKey: statsKeys.roomDevices,
    queryFn: ({ signal }) => fetchRoomDevices(signal),
  });
