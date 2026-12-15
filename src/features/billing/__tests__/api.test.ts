import { QueryClient } from '@tanstack/react-query';
import type { z } from 'zod';

import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';
import {
  fetchBillForecast,
  fetchBillHistory,
  fetchDeviceForecasts,
  fetchRunningBill,
} from '@/features/billing/api';
import { currentBillQuery } from '@/features/billing/queries';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
const request = apiClient.request as jest.Mock;

const tiers = [1, 2, 3, 4, 5, 6].map((n) => ({
  tier_no: n,
  from_kwh: (n - 1) * 100,
  to_kwh: n === 6 ? null : n * 100,
  price_per_kwh: 2000 + n,
  kwh: n <= 4 ? 50 : 0,
  amount: n <= 4 ? (2000 + n) * 50 : 0,
}));

const current = {
  period_start: '2026-11-15',
  period_end: '2026-12-14',
  status: 'open',
  coverage: 0.99,
  tariff_straddle: false,
  vat_rate: 0.08,
  tariff_doc: 'QĐ 2892/QĐ-BCT',
  kwh: 312.5,
  amount_before_vat: 850_000,
  vat_amount: 68_000,
  amount_total: 918_000,
  tier_no: 5,
  tiers,
  today_kwh: 12.4,
  today_amount: 38_000,
};

const forecast = {
  period_start: '2026-11-15',
  period_end: '2026-12-14',
  kwh: 440,
  amount: 1_300_000,
  tier_no: 6,
  next: {
    tier_no: 6,
    from_kwh: 400,
    price_per_kwh: 2006,
    on: '2026-12-11',
    probability: 0.72,
  },
  basis_days: 30,
  as_of: '2026-12-02',
  method: 'context',
  model_version: 'ctx-v1-20261202',
  kwh_p10: 410,
  kwh_p50: 440,
  kwh_p90: 475,
  amount_p10: 1_200_000,
  amount_p90: 1_410_000,
  change: { amount: 25_000, parts: { weather: 20_000, used: 5_000 } },
  accuracy: { source: 'backtest', error_pct: 4.2, cycles: 6 },
  simulated: ['heater'],
};

const deviceForecastsPayload = {
  period_end: '2026-12-14',
  as_of: '2026-12-02',
  devices: [
    {
      device_id: 'dev-1',
      name: 'Điều hoà',
      type: 'ac',
      simulated: false,
      method: 'model',
      confidence: 'high',
      error_pct: 8.5,
      backtest_days: 28,
      next_days: [
        { date: '2026-12-03', kwh: 5.2, kwh_p10: 4.1, kwh_p90: 6.4, amount: 18_000 },
        { date: '2026-12-04', kwh: null, kwh_p10: null, kwh_p90: null, amount: null },
      ],
      kwh: 120,
      kwh_p10: 100,
      kwh_p90: 145,
      amount: 420_000,
      explain: {
        usual_kwh_day: 4.5,
        forecast_kwh_day: 5.2,
        explainable: true,
        factors: [
          {
            key: 'temperature',
            kwh_day: 0.7,
            amount: 2_400,
            now: 31,
            before: 28,
            recent_temp: null,
            usual_temp: null,
          },
        ],
        busiest: { date: '2026-12-03', kwh: 5.2, kwh_p10: 4.1, kwh_p90: 6.4, amount: 18_000 },
      },
      advice: [
        {
          key: 'heater_setpoint',
          saved_kwh: 15,
          saved_amount: 52_000,
          avoids_tier: 6,
          params: { degrees: 2, setpoint: 26 },
        },
      ],
    },
  ],
};

// The real client parses the body with the call's schema; the mock does the same.
const reply = (body: unknown, { schema }: { schema: z.ZodType }) =>
  body instanceof Error ? Promise.reject(body) : Promise.resolve(schema.parse(body));

beforeEach(() => request.mockReset());

test('refreshing the running bill updates the bill read by Now', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  request
    .mockImplementationOnce((_path: string, options: { schema: z.ZodType }) =>
      reply(current, options),
    )
    .mockImplementationOnce((_path: string, options: { schema: z.ZodType }) =>
      reply({ ...current, kwh: 320 }, options),
    );
  await client.query(currentBillQuery());
  await client.query(currentBillQuery());

  expect(client.getQueryData(currentBillQuery().queryKey)).toMatchObject({ kwh: 320 });
  expect(request.mock.calls.map(([path]) => path)).toEqual([
    '/billing/current',
    '/billing/current',
  ]);
});

test('unexpected forecast errors are thrown', async () => {
  const error = new ApiError(500, 'forecast failed', null);
  request.mockRejectedValueOnce(error);
  await expect(fetchBillForecast()).rejects.toBe(error);
});

test('a renamed forecast field or an empty tier list fails the contract', async () => {
  const { on, ...rest } = forecast.next;
  request.mockImplementationOnce((_path: string, options: { schema: z.ZodType }) =>
    reply({ ...forecast, next: { ...rest, date: on } }, options),
  );
  await expect(fetchBillForecast()).rejects.toThrow();
  request.mockImplementationOnce((_path: string, options: { schema: z.ZodType }) =>
    reply({ ...current, tiers: [] }, options),
  );
  await expect(fetchRunningBill()).rejects.toThrow();
});

test('fetches and maps the full running bill, returning null on tariff/home 404', async () => {
  request.mockImplementationOnce((_path: string, options: { schema: z.ZodType }) =>
    reply(current, options),
  );
  await expect(fetchRunningBill()).resolves.toMatchObject({
    periodStart: '2026-11-15',
    periodEnd: '2026-12-14',
    status: 'open',
    coverage: 0.99,
    tariffStraddle: false,
    vatRate: 0.08,
    tariffDoc: 'QĐ 2892/QĐ-BCT',
    kwh: 312.5,
    amountBeforeVat: 850_000,
    vatAmount: 68_000,
    amountTotal: 918_000,
    tier: 5,
    todayKwh: 12.4,
    todayAmount: 38_000,
  });

  request.mockRejectedValueOnce(new ApiError(404, 'no tariff', { code: 'tariff_not_found' }));
  await expect(fetchRunningBill()).resolves.toBeNull();

  const boom = new ApiError(500, 'boom', null);
  request.mockRejectedValueOnce(boom);
  await expect(fetchRunningBill()).rejects.toBe(boom);
});

test('fetches and maps the rich end-of-period forecast, returning null when unavailable', async () => {
  request.mockImplementationOnce((_path: string, options: { schema: z.ZodType }) =>
    reply(forecast, options),
  );
  await expect(fetchBillForecast()).resolves.toMatchObject({
    kwh: 440,
    amount: 1_300_000,
    tier: 6,
    method: 'context',
    kwhP10: 410,
    kwhP90: 475,
    amountP10: 1_200_000,
    amountP90: 1_410_000,
    next: { tier: 6, fromKwh: 400, pricePerKwh: 2006, on: '2026-12-11', probability: 0.72 },
    change: { amount: 25_000, parts: { weather: 20_000, used: 5_000 } },
    accuracy: { source: 'backtest', errorPct: 4.2, cycles: 6 },
    simulated: ['heater'],
  });

  request.mockRejectedValueOnce(new ApiError(404, 'wait', { code: 'forecast_unavailable' }));
  await expect(fetchBillForecast()).resolves.toBeNull();
});

test('maps the bill history including coverage and tariffStraddle, returning [] on home_not_found', async () => {
  request.mockImplementationOnce((_path: string, options: { schema: z.ZodType }) =>
    reply(
      [
        {
          period_start: '2026-10-15',
          period_end: '2026-11-14',
          kwh: 400,
          amount: 900_000,
          coverage: 0.92,
          tariff_straddle: true,
        },
      ],
      options,
    ),
  );
  await expect(fetchBillHistory()).resolves.toEqual([
    {
      periodStart: '2026-10-15',
      periodEnd: '2026-11-14',
      month: '2026-10',
      kwh: 400,
      cost: 900_000,
      coverage: 0.92,
      tariffStraddle: true,
    },
  ]);

  request.mockRejectedValueOnce(new ApiError(404, 'no home', { code: 'home_not_found' }));
  await expect(fetchBillHistory()).resolves.toEqual([]);
});

test('fetches and maps device forecasts', async () => {
  request.mockImplementationOnce((_path: string, options: { schema: z.ZodType }) =>
    reply(deviceForecastsPayload, options),
  );
  const result = await fetchDeviceForecasts();
  expect(result.status).toBe('available');
  if (result.status !== 'available') return;
  expect(result.data).toMatchObject({
    periodEnd: '2026-12-14',
    asOf: '2026-12-02',
  });
  expect(result.data.devices[0]).toMatchObject({
    deviceId: 'dev-1',
    name: 'Điều hoà',
    type: 'ac',
    confidence: 'high',
    kwh: 120,
    amount: 420_000,
    advice: [{ key: 'heater_setpoint', savedAmount: 52_000, avoidsTier: 6 }],
  });
});

test.each(['forecast_unavailable', 'tariff_not_found', 'home_not_found'])(
  'preserves %s as a device forecast data state',
  async (reason) => {
    request.mockRejectedValueOnce(new ApiError(404, 'unavailable', { code: reason }));
    await expect(fetchDeviceForecasts()).resolves.toEqual({ status: 'unavailable', reason });
  },
);

test.each([
  [403, 'detail_restricted'],
  [404, 'unknown_code'],
  [500, 'forecast_unavailable'],
])('throws device forecast errors with status %s and code %s', async (status, code) => {
  const error = new ApiError(status, 'forecast error', { code });
  request.mockRejectedValueOnce(error);
  await expect(fetchDeviceForecasts()).rejects.toBe(error);
});

test('keeps recognized device factors and advice when the server adds new keys', async () => {
  const device = deviceForecastsPayload.devices[0];
  request.mockImplementationOnce((_path: string, options: { schema: z.ZodType }) =>
    reply(
      {
        ...deviceForecastsPayload,
        devices: [
          {
            ...device,
            explain: {
              ...device.explain,
              factors: [
                ...device.explain.factors,
                { ...device.explain.factors[0], key: 'future_factor' },
              ],
            },
            advice: [...device.advice, { ...device.advice[0], key: 'future_tip' }],
          },
        ],
      },
      options,
    ),
  );

  const result = await fetchDeviceForecasts();
  expect(result.status).toBe('available');
  if (result.status !== 'available') return;
  expect(result.data.devices[0].explain?.factors.map(({ key }) => key)).toEqual(['temperature']);
  expect(result.data.devices[0].advice.map(({ key }) => key)).toEqual(['heater_setpoint']);
});
