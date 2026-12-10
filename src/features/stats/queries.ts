import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { fetchCohort, fetchDailyStats, fetchPowerSeries, fetchRoomDevices } from './api';
import type { PowerRange } from './expected';

export const statsKeys = {
  all: ['stats'] as const,
  power: (range: PowerRange) => ['stats', 'power', range] as const,
  daily: (byDay: boolean) => ['stats', 'daily', byDay] as const,
  cohort: ['stats', 'cohort'] as const,
  roomDevices: ['stats', 'room-devices'] as const,
};

export const powerSeriesQuery = (range: PowerRange) =>
  queryOptions({
    queryKey: statsKeys.power(range),
    queryFn: ({ signal }) => fetchPowerSeries(range, Date.now(), signal),
    placeholderData: keepPreviousData,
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
