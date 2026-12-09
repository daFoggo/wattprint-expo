import type { z } from 'zod';

import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/session';

import { fetchBillHistory, fetchCurrentBill } from './api';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));
const request = apiClient.request as jest.Mock;

const tiers = [1, 2, 3, 4, 5, 6].map((n) => ({
  tier_no: n,
  from_kwh: (n - 1) * 100,
  to_kwh: n === 6 ? null : n * 100,
  price_per_kwh: 2000 + n,
  kwh: 0,
  amount: 0,
}));
const current = { kwh: 312.5, tier_no: 5, tiers, amount_total: 1 };
const forecast = {
  kwh: 440,
  amount: 1_300_000,
  next: { tier_no: 6, from_kwh: 400, price_per_kwh: 2006, on: '2026-12-11' },
};

// The real client parses the body with the call's schema; the mock does the same.
const reply = (body: unknown, { schema }: { schema: z.ZodType }) =>
  body instanceof Error ? Promise.reject(body) : Promise.resolve(schema.parse(body));

const routes =
  (forecastResult: unknown, currentBody: unknown = current) =>
  (path: string, options: { schema: z.ZodType }) =>
    reply(path === '/billing/current' ? currentBody : forecastResult, options);

beforeEach(() => request.mockReset());

test('joins the running bill and its forecast', async () => {
  request.mockImplementation(routes(forecast));
  const bill = await fetchCurrentBill();
  expect(bill).toMatchObject({
    kwhToDate: 312.5,
    forecastKwh: 440,
    forecastCost: 1_300_000,
    tier: 5,
    nextTier: { index: 6, date: '2026-12-11' },
    missingData: false,
  });
  expect(bill.tiers[5]).toEqual({ index: 6, fromKwh: 500, toKwh: null, price: 2006 });
});

test('404 forecast_unavailable is a bill without forecast, not a failure', async () => {
  const unavailable = new ApiError(404, 'x', { code: 'forecast_unavailable' });
  request.mockImplementation(routes(unavailable));
  await expect(fetchCurrentBill()).resolves.toMatchObject({
    missingData: true,
    forecastKwh: 312.5,
    forecastCost: 0,
  });
});

test('any other forecast error is thrown', async () => {
  const other = new ApiError(404, 'x', { code: 'tariff_not_found' });
  request.mockImplementation(routes(other));
  await expect(fetchCurrentBill()).rejects.toBe(other);
});

test('a renamed forecast field or a short tier list fails the contract', async () => {
  const { on, ...rest } = forecast.next;
  request.mockImplementation(routes({ ...forecast, next: { ...rest, date: on } }));
  await expect(fetchCurrentBill()).rejects.toThrow();
  request.mockImplementation(routes(forecast, { ...current, tiers: tiers.slice(0, 5) }));
  await expect(fetchCurrentBill()).rejects.toThrow();
});

test('maps the bill history', async () => {
  request.mockImplementation((_path: string, options: { schema: z.ZodType }) =>
    reply(
      [
        {
          period_start: '2026-10-15',
          period_end: '2026-11-14',
          kwh: 400,
          amount: 900_000,
          coverage: 1,
        },
      ],
      options,
    ),
  );
  await expect(fetchBillHistory()).resolves.toEqual([
    { periodStart: '2026-10-15', periodEnd: '2026-11-14', kwh: 400, cost: 900_000 },
  ]);
});
