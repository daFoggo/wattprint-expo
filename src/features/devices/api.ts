import { z } from 'zod';

import { apiClient } from '@/lib/auth/session';

import {
  deviceDetailReadSchema,
  deviceReadSchema,
  toDevice,
  toDeviceDetail,
  type Device,
  type DeviceDetail,
} from './schemas';

export async function fetchDevices(signal?: AbortSignal): Promise<Device[]> {
  const rows = await apiClient.request('/energy/devices', {
    schema: z.array(deviceReadSchema),
    signal,
  });
  return rows.map(toDevice);
}

export async function fetchDevice(id: string, signal?: AbortSignal): Promise<DeviceDetail> {
  const read = await apiClient.request(`/energy/devices/${encodeURIComponent(id)}`, {
    schema: deviceDetailReadSchema,
    signal,
  });
  return toDeviceDetail(read);
}
