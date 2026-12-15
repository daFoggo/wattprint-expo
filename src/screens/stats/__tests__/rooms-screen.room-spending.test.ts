import { z } from 'zod';

import { fetchDevices } from '@/features/devices/api';
import { buildRoomSpending, selectRoomDevices } from '@/features/energy/rooms';
import { apiClient } from '@/lib/auth/session';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
const request = jest.mocked(apiClient.request);

const reply = (value: unknown, options: { schema: z.ZodType }) =>
  Promise.resolve(options.schema.parse(value));

describe('room spending', () => {
  test('prices devices by bill average rate, groups rooms, and attaches forecasts', async () => {
    request.mockImplementationOnce((_path: string, options: { schema: z.ZodType }) =>
      reply(
        [
          {
            id: 'd1',
            name: 'AC',
            room: 'Bedroom',
            type: 'ac',
            month_kwh: 100,
            on: null,
            watts: null,
            today_kwh: 0,
            estimate: null,
          },
          {
            id: 'd2',
            name: 'TV',
            room: 'Bedroom',
            type: 'tv',
            month_kwh: 50,
            on: null,
            watts: null,
            today_kwh: 0,
            estimate: null,
          },
          {
            id: 'd3',
            name: 'Fridge',
            room: 'Kitchen',
            type: 'fridge',
            month_kwh: 50,
            on: null,
            watts: null,
            today_kwh: 0,
            estimate: null,
          },
        ],
        options,
      ),
    );

    const devices = selectRoomDevices(await fetchDevices());
    // 300 kWh in the cycle, 200 of them explained by devices: the rooms share 2.000 đ/kWh, not the whole bill.
    const data = buildRoomSpending(devices, { amountTotal: 600_000, kwh: 300 }, [
      { deviceId: 'd1', amount: 120_000 },
      { deviceId: 'd2', amount: 30_000 },
    ]);
    expect(request.mock.calls.map(([path]) => path)).toEqual(['/energy/devices']);
    expect(data.byRoom).toBe(true);
    expect(data.totalAmount).toBe(400_000);
    expect(data.categories.map((c) => [c.label, c.value, c.forecastRemaining])).toEqual([
      ['Bedroom', 300_000, 150_000],
      ['Kitchen', 100_000, null],
    ]);
  });

  test('uses the fallback rate when no bill or forecasts are available', () => {
    const data = buildRoomSpending(
      [{ id: 'd1', name: 'Fridge', room: null, type: 'fridge', monthKwh: 10 }],
      undefined,
      [],
    );
    expect(data.byRoom).toBe(false);
    expect(data.totalAmount).toBe(27_000);
    expect(data.categories[0].forecastRemaining).toBeNull();
  });
});
