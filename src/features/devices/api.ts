import { z } from 'zod';

import { apiClient } from '@/lib/session';

import { deviceReadSchema, toDevice, type Device } from './schemas';

export async function fetchDevices(signal?: AbortSignal): Promise<Device[]> {
  const rows = await apiClient.request('/energy/devices', {
    schema: z.array(deviceReadSchema),
    signal,
  });
  return rows.map(toDevice);
}
