import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';

import { fetchAlerts, fetchWatches, type AlertPage } from './api';

export const alertsKeys = {
  inbox: (homeId: string) => ['alerts', 'inbox', homeId] as const,
  list: (homeId: string, daily: boolean) => [...alertsKeys.inbox(homeId), 'list', daily] as const,
  recent: (homeId: string, daily: boolean) =>
    [...alertsKeys.inbox(homeId), 'recent', daily] as const,
  device: (homeId: string, deviceId: string) =>
    ['alerts', 'inbox', homeId, 'device', deviceId] as const,
  watches: (homeId: string) => ['alerts', 'watches', homeId] as const,
};

export function nextAlertOffset(page: AlertPage, offset: number) {
  const next = offset + page.rowCount;
  return page.rowCount > 0 && next < page.total ? next : undefined;
}

export const alertsQuery = (homeId: string, daily: boolean) =>
  infiniteQueryOptions({
    queryKey: alertsKeys.list(homeId, daily),
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) => fetchAlerts(pageParam, signal),
    getNextPageParam: (page, _pages, offset) => nextAlertOffset(page, offset),
  });

export const deviceAlertsQuery = (homeId: string, deviceId: string) =>
  queryOptions({
    queryKey: alertsKeys.device(homeId, deviceId),
    queryFn: async ({ signal }) => {
      const page = await fetchAlerts(0, signal, undefined, 5);
      return page.alerts.filter(
        (row) => row.device?.id === deviceId && row.kind === 'device_anomaly',
      );
    },
  });

export const deviceAlertQuery = (homeId: string, deviceId: string) =>
  queryOptions({
    ...deviceAlertsQuery(homeId, deviceId),
    select: (alerts) => alerts.find((alert) => alert.status !== 'resolved') ?? null,
  });

export const watchesQuery = (homeId: string) =>
  queryOptions({
    queryKey: alertsKeys.watches(homeId),
    queryFn: ({ signal }) => fetchWatches(signal),
  });

export const recentAlertsQuery = (homeId: string, daily: boolean) =>
  queryOptions({
    queryKey: alertsKeys.recent(homeId, daily),
    queryFn: async ({ signal }) => {
      const page = await fetchAlerts(0, signal, 'open', 5);
      return { count: page.total, recent: page.alerts };
    },
  });
