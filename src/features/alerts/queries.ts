import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';

import { fetchAlerts, fetchWatches, type AlertPage } from './api';

export const alertsKeys = {
  inbox: (homeId: string) => ['alerts', 'inbox', homeId] as const,
  device: (homeId: string, deviceId: string) =>
    ['alerts', 'inbox', homeId, 'device', deviceId] as const,
  watches: (homeId: string) => ['alerts', 'watches', homeId] as const,
};

export function nextAlertOffset(page: AlertPage, offset: number) {
  const next = offset + page.rowCount;
  return page.rowCount > 0 && next < page.total ? next : undefined;
}

export const alertsQuery = (homeId: string) =>
  infiniteQueryOptions({
    queryKey: alertsKeys.inbox(homeId),
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) => fetchAlerts(pageParam, signal),
    getNextPageParam: (page, _pages, offset) => nextAlertOffset(page, offset),
  });

export const deviceAlertQuery = (homeId: string, deviceId: string) =>
  queryOptions({
    queryKey: alertsKeys.device(homeId, deviceId),
    queryFn: async ({ signal }) => {
      let offset: number | undefined = 0;
      while (offset !== undefined) {
        const page = await fetchAlerts(offset, signal);
        const alert = page.alerts.find(
          (row) =>
            row.status !== 'resolved' &&
            row.device?.id === deviceId &&
            row.kind === 'device_anomaly',
        );
        if (alert) return alert;
        // The API orders unresolved rows first, including kinds the app doesn't recognize.
        if (page.hasResolved) break;
        offset = nextAlertOffset(page, offset);
      }
      return null;
    },
  });

export const watchesQuery = (homeId: string) =>
  queryOptions({
    queryKey: alertsKeys.watches(homeId),
    queryFn: ({ signal }) => fetchWatches(signal),
  });
