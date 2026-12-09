import type { z } from 'zod';

import { apiClient } from '@/lib/session';

import { fetchDevices } from './api';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));
const request = apiClient.request as jest.Mock;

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

test('maps the device list rows to app devices', async () => {
  request.mockResolvedValue([row]);
  await expect(fetchDevices()).resolves.toEqual([
    {
      id: 'd1',
      name: 'Điều hòa',
      room: 'Phòng khách',
      type: 'ac',
      on: true,
      watts: 1120.5,
      todayKwh: 3.2,
      periodKwh: 80,
      confidence: 'medium',
    },
  ]);
});

test('a device type the app has no icon for is `unknown`, a missing estimate has no confidence', async () => {
  const rows = [{ ...row, type: 'dehumidifier', on: null, watts: null, estimate: null }];
  // The real client parses the body with the call's schema; the mock does the same.
  request.mockImplementation((_path: string, { schema }: { schema: z.ZodType }) =>
    Promise.resolve(schema.parse(rows)),
  );
  await expect(fetchDevices()).resolves.toMatchObject([
    { type: 'unknown', on: null, watts: null, confidence: null },
  ]);
});
