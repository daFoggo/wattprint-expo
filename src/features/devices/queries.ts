import { queryOptions } from '@tanstack/react-query';

import { ApiError } from '@/lib/errors';
import { mockResponse } from '@/lib/mock';

import { dailyDeviceDetails, dailyDevices, deviceDetails, devices } from './mock-data';

export const devicesKeys = {
  list: ['devices', 'list'] as const,
  detail: (id: string) => ['devices', 'detail', id] as const,
};

export const devicesQuery = () =>
  queryOptions({
    queryKey: devicesKeys.list,
    queryFn: () =>
      mockResponse((scenario) => {
        if (scenario === 'empty') return [];
        return scenario === 'daily' ? dailyDevices : devices;
      }),
  });

export const deviceQuery = (id: string) =>
  queryOptions({
    queryKey: devicesKeys.detail(id),
    queryFn: () =>
      mockResponse((scenario) => {
        const details = scenario === 'daily' ? dailyDeviceDetails : deviceDetails;
        const detail = details.find((device) => device.id === id);
        if (scenario === 'empty' || !detail) throw new ApiError(404, 'not_found', null);
        return detail;
      }),
  });
