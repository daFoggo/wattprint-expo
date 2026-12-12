import { QueryClient } from '@tanstack/react-query';
import type { z } from 'zod';

import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/session';

import { fetchCohort, fetchDailyStats, fetchPowerSeries, fetchRoomDevices } from './api';
import { powerRangesQuery } from './queries';
import { buildRoomSpending } from './rooms';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));
const request = apiClient.request as jest.Mock;

const reply = (body: unknown, { schema }: { schema: z.ZodType }) =>
  body instanceof Error ? Promise.reject(body) : Promise.resolve(schema.parse(body));

beforeEach(() => request.mockReset());

describe('fetchPowerSeries', () => {
  const now = Date.parse('2026-11-21T04:30:00Z');

  test('loads day power series with expected band, usual watts and today delta', async () => {
    request.mockImplementation((path: string, options: { schema: z.ZodType }) => {
      if (path.startsWith('/energy/series?')) {
        return reply(
          [
            {
              ts: '2026-11-21T03:00:00Z',
              avg_w: 900,
              min_w: 200,
              max_w: 1200,
              energy_wh: 225,
              coarsened: true,
            },
            {
              ts: '2026-11-21T04:15:00Z',
              avg_w: 1500,
              min_w: 300,
              max_w: 1800,
              energy_wh: 375,
              coarsened: false,
            },
          ],
          options,
        );
      }
      if (path.startsWith('/expected?')) {
        return reply(
          [
            { ts: '2026-11-21T03:00:00Z', p10: 0.4, p50: 0.8, p90: 1.2, kwh: 1.0 },
            { ts: '2026-11-21T04:00:00Z', p10: 0.6, p50: 1.2, p90: 1.8, kwh: 1.4 },
          ],
          options,
        );
      }
      throw new Error(`Unexpected path: ${path}`);
    });

    const data = await fetchPowerSeries('day', now);
    expect(data.range).toBe('day');
    expect(data.coarsened).toBe(true);
    expect(data.averageWatts).toBe(1200);
    expect(data.points).toEqual([
      { ts: Date.parse('2026-11-21T03:00:00Z'), watts: 900 },
      { ts: Date.parse('2026-11-21T04:15:00Z'), watts: 1500 },
    ]);
    expect(data.usual).toEqual([800, 1200]);
    expect(data.band).toEqual([
      { low: 400, high: 1200 },
      { low: 600, high: 1800 },
    ]);
    // actual = 2.4, expected = 2.0 -> +20%
    expect(data.deltaVsUsual).toBeCloseTo(0.2);
  });

  test('skips /expected for non-day ranges', async () => {
    request.mockImplementation((path: string, options: { schema: z.ZodType }) => {
      expect(path).toContain('max_points=168');
      return reply(
        [{ ts: '2026-11-21T03:00:00Z', avg_w: 500, min_w: 100, max_w: 800, energy_wh: 500 }],
        options,
      );
    });

    const data = await fetchPowerSeries('week', now);
    expect(request).toHaveBeenCalledTimes(1);
    expect(data.usual).toBeNull();
    expect(data.band).toBeNull();
    expect(data.deltaVsUsual).toBeNull();
  });

  test('treats 403 detail_restricted on /expected as missing usual, not a failure', async () => {
    request.mockImplementation((path: string, options: { schema: z.ZodType }) => {
      if (path.startsWith('/energy/series?')) {
        return reply(
          [{ ts: '2026-11-21T03:00:00Z', avg_w: 500, min_w: 100, max_w: 800, energy_wh: 500 }],
          options,
        );
      }
      return Promise.reject(new ApiError(403, 'restricted', { code: 'detail_restricted' }));
    });

    const data = await fetchPowerSeries('day', now);
    expect(data.usual).toBeNull();
    expect(data.band).toBeNull();
  });

  test('rethrows unexpected errors from /expected', async () => {
    const boom = new ApiError(500, 'boom', null);
    request.mockImplementation((path: string, options: { schema: z.ZodType }) => {
      if (path.startsWith('/energy/series?')) return reply([], options);
      return Promise.reject(boom);
    });
    await expect(fetchPowerSeries('day', now)).rejects.toBe(boom);
  });
});

describe('fetchDailyStats', () => {
  test('builds daily kWh and standby baseline from 90-day series and overview', async () => {
    const now = Date.parse('2026-11-03T05:00:00Z');
    request.mockImplementation((path: string, options: { schema: z.ZodType }) => {
      if (path.startsWith('/energy/series?')) {
        expect(path).toContain('max_points=90');
        return reply(
          [
            { ts: '2026-10-31T17:00:00Z', avg_w: 400, min_w: 120, max_w: 900, energy_wh: 9600 },
            { ts: '2026-11-02T17:00:00Z', avg_w: 500, min_w: 135, max_w: 1000, energy_wh: 6000 },
          ],
          options,
        );
      }
      if (path === '/energy/overview') {
        return reply({ live: null, today: { kwh: 6, typical_kwh: 5 } }, options);
      }
      throw new Error(`Unexpected path: ${path}`);
    });

    const stats = await fetchDailyStats(false, now);
    expect(stats.days).toEqual([
      { date: '2026-11-01', value: 9.6 },
      { date: '2026-11-02', value: 0 },
      { date: '2026-11-03', value: 6 },
    ]);
    expect(stats.baseline).toEqual([
      { date: '2026-11-01', watts: 120 },
      { date: '2026-11-03', watts: 135 },
    ]);
  });
});

describe('fetchCohort', () => {
  test('maps cohort fields including nullable kwh', async () => {
    request.mockImplementation((path: string, options: { schema: z.ZodType }) => {
      expect(path).toBe('/insights/cohort');
      return reply(
        {
          cohort_key: 'vn-apt',
          period: '2026-11-09',
          homes: 35,
          days: 30,
          p10: 130,
          p33: 187,
          p66: 274,
          p90: 403,
          kwh: null,
        },
        options,
      );
    });

    await expect(fetchCohort()).resolves.toEqual({
      cohortKey: 'vn-apt',
      period: '2026-11-09',
      homes: 35,
      days: 30,
      p10: 130,
      p33: 187,
      p66: 274,
      p90: 403,
      kwh: null,
    });
  });

  test('returns null for 404 cohort_too_small and rethrows other errors', async () => {
    request.mockRejectedValueOnce(new ApiError(404, 'too small', { code: 'cohort_too_small' }));
    await expect(fetchCohort()).resolves.toBeNull();

    const boom = new ApiError(500, 'boom', null);
    request.mockRejectedValueOnce(boom);
    await expect(fetchCohort()).rejects.toBe(boom);
  });
});

describe('room spending', () => {
  test('prices devices by bill average rate, groups rooms, and attaches forecasts', async () => {
    request.mockImplementationOnce((_path: string, options: { schema: z.ZodType }) =>
      reply(
        [
          { id: 'd1', name: 'AC', room: 'Bedroom', type: 'ac', month_kwh: 100 },
          { id: 'd2', name: 'TV', room: 'Bedroom', type: 'tv', month_kwh: 50 },
          { id: 'd3', name: 'Fridge', room: 'Kitchen', type: 'fridge', month_kwh: 50 },
        ],
        options,
      ),
    );

    const devices = await fetchRoomDevices();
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

test('powerRangesQuery loads all four ranges at one reading time', async () => {
  jest.spyOn(Date, 'now').mockReturnValueOnce(Date.parse('2026-11-21T04:30:00Z'));
  request.mockImplementation((path: string, options: { schema: z.ZodType }) => reply([], options));
  const data = await new QueryClient().query(powerRangesQuery('h'));
  expect(Object.keys(data)).toEqual(['day', 'week', 'month', 'quarter']);
  const untils = request.mock.calls
    .map(([path]: [string]) => path)
    .filter((path) => path.startsWith('/energy/series?'))
    .map((path) => new URLSearchParams(path.split('?')[1]).get('until'));
  expect(untils).toEqual(Array(4).fill('2026-11-21T04:30:00.000Z'));
});
