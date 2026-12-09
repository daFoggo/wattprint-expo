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

const routes = (forecastResult: unknown) => (path: string) => {
  if (path === '/billing/current') return Promise.resolve(current);
  return forecastResult instanceof Error
    ? Promise.reject(forecastResult)
    : Promise.resolve(forecastResult);
};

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

test('maps the bill history', async () => {
  request.mockResolvedValue([
    {
      period_start: '2026-10-15',
      period_end: '2026-11-14',
      kwh: 400,
      amount: 900_000,
      coverage: 1,
    },
  ]);
  await expect(fetchBillHistory()).resolves.toEqual([
    { periodStart: '2026-10-15', periodEnd: '2026-11-14', kwh: 400, cost: 900_000 },
  ]);
});
