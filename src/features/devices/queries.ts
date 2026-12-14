import { queryOptions } from '@tanstack/react-query';

import { fetchDevice, fetchDevices } from './api';

export const devicesKeys = {
  all: ['devices'] as const,
  list: ['devices', 'list'] as const,
  detail: (id: string) => ['devices', 'detail', id] as const,
};

export const devicesQuery = () =>
  queryOptions({
    queryKey: devicesKeys.list,
    queryFn: ({ signal }) => fetchDevices(signal),
  });

export const deviceQuery = (id: string) =>
  queryOptions({
    queryKey: devicesKeys.detail(id),
    queryFn: ({ signal }) => fetchDevice(id, signal),
  });
