import type { z } from 'zod';

import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';
import { fetchDevice, fetchDevices } from '@/features/devices/api';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
const request = apiClient.request as jest.Mock;

const parseWithSchema =
  (payload: unknown) =>
  (_path: string, { schema }: { schema: z.ZodType }) =>
    Promise.resolve(schema.parse(payload));

const row = {
  id: 'd1',
  name: 'Điều hòa',
  room: 'Phòng khách',
  type: 'ac',
  show_on_timeline: true,
  on: true,
  watts: 1120.5,
  today_kwh: 3.2,
  month_kwh: 80,
  week_kwh: [1, 2],
  estimate: { level: 'medium' },
};

beforeEach(() => request.mockReset());

test('maps the device list rows to app devices including catalogType', async () => {
  request.mockImplementation(parseWithSchema([row]));
  await expect(fetchDevices()).resolves.toEqual([
    {
      id: 'd1',
      name: 'Điều hòa',
      room: 'Phòng khách',
      type: 'ac',
      catalogType: 'ac',
      on: true,
      watts: 1120.5,
      todayKwh: 3.2,
      weekKwh: 3,
      periodKwh: 80,
      confidence: 'medium',
    },
  ]);
});

test('maps backend catalog codes to known icons and preserves catalogType for unknown icons', async () => {
  const rows = [
    { ...row, id: 'd2', type: 'washing_machine' },
    { ...row, id: 'd3', type: 'fridge_freezer' },
    { ...row, id: 'd4', type: 'television' },
    { ...row, id: 'd5', type: 'dehumidifier', on: null, watts: null, estimate: null },
  ];
  request.mockImplementation(parseWithSchema(rows));
  await expect(fetchDevices()).resolves.toMatchObject([
    { id: 'd2', type: 'washer', catalogType: 'washing_machine' },
    { id: 'd3', type: 'fridge', catalogType: 'fridge_freezer' },
    { id: 'd4', type: 'tv', catalogType: 'television' },
    {
      id: 'd5',
      type: 'unknown',
      catalogType: 'dehumidifier',
      on: null,
      watts: null,
      confidence: null,
    },
  ]);
});

test('maps GET /energy/devices/{id} detail payload to app DeviceDetail', async () => {
  const payload = {
    ...row,
    typical_w: 1100,
    tip: 'Set to 26 C',
    avg_on_w: 910.4,
    peak_w: 1380.2,
    home_share: 0.41,
    days: [{ date: '2026-12-10', kwh: 3.2, peak_w: 1200, longest_min: 95 }],
    power: [{ ts: 1_765_324_800_000, watts: 920 }],
    cycles: [{ start: 1_765_324_800_000, end: null, kwh: 0.8 }],
  };
  request.mockImplementation(parseWithSchema(payload));
  await expect(fetchDevice('d1')).resolves.toEqual({
    id: 'd1',
    name: 'Điều hòa',
    room: 'Phòng khách',
    type: 'ac',
    catalogType: 'ac',
    on: true,
    watts: 1120.5,
    todayKwh: 3.2,
    weekKwh: 3,
    periodKwh: 80,
    confidence: 'medium',
    typicalW: 1100,
    tip: 'Set to 26 C',
    avgOnW: 910.4,
    peakW: 1380.2,
    homeShare: 0.41,
    days: [{ date: '2026-12-10', kwh: 3.2, peakW: 1200, longestMin: 95 }],
    power: [{ ts: 1_765_324_800_000, watts: 920 }],
    cycles: [{ start: 1_765_324_800_000, end: null, kwh: 0.8 }],
  });
  expect(request).toHaveBeenCalledWith(
    '/energy/devices/d1',
    expect.objectContaining({ schema: expect.anything() }),
  );
});

test('propagates 404 device_not_found from fetchDevice', async () => {
  request.mockRejectedValueOnce(new ApiError(404, 'Not found', { code: 'device_not_found' }));
  await expect(fetchDevice('missing')).rejects.toThrow(ApiError);
});
