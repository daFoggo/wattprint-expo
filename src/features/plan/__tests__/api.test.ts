import { ContractError, ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';
import {
  createPlan,
  fetchPlan,
  fetchPlanBasis,
  fetchPlanHistory,
  fetchPlanRecord,
  stopPlan,
} from '@/features/plan/api';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
const request = jest.mocked(apiClient.request);
const id = 'd456fac8-48dc-4b71-ac23-dae3f7971280';
const action = {
  device_id: null,
  key: 'always_on' as const,
  label: 'Standby',
  kwh: 12,
  amount: 35000,
  baseline: 80,
  watts: 20,
};
const plan = {
  id,
  start_on: '2026-12-08',
  end_on: '2026-12-20',
  model_version: 'ctx-v3',
  sigma: 1.5,
  bias: -0.3,
  forecast_kwh: 410,
  actions: [action],
  days: [{ date: '2026-12-08', expected: 12.2, actual: 8 }],
  status: 'active',
  created_at: '2026-12-08T03:00:00Z',
};
const record = { ...plan, status: 'stopped', mine: false, stopped_at: '2026-12-10T00:00:00Z' };

beforeEach(() => request.mockReset());

test('normalizes plan reads, including old days without device measurements', async () => {
  request.mockImplementation(async (_path, options) => options.schema.parse(plan));
  expect(await fetchPlan()).toMatchObject({
    id,
    startOn: '2026-12-08',
    forecastKwh: 410,
    days: [{ date: '2026-12-08', expected: 12.2, actual: 8, devices: {} }],
  });
  expect(request).toHaveBeenCalledWith('/insights/plans/current', expect.anything());
});

test('lists history and opens an individual record with ownership', async () => {
  request.mockImplementation(async (path, options) =>
    options.schema.parse(path.endsWith('/history') ? [record] : record),
  );
  expect(await fetchPlanHistory()).toEqual([await fetchPlanRecord(id)]);
  expect(await fetchPlanRecord(id)).toMatchObject({
    id,
    mine: false,
    stoppedAt: record.stopped_at,
  });
  expect(request).toHaveBeenLastCalledWith('/insights/plans/' + id, expect.anything());
});

test('recognizes documented absence and propagates unrelated errors', async () => {
  request.mockRejectedValueOnce(new ApiError(404, 'missing', { code: 'plan_not_found' }));
  await expect(fetchPlan()).resolves.toBeNull();
  request.mockRejectedValueOnce(new ApiError(422, 'missing', { code: 'no_forecast' }));
  await expect(fetchPlanBasis()).resolves.toBeNull();
  const failure = new ApiError(404, 'unrelated', { code: 'home_not_found' });
  request.mockRejectedValueOnce(failure);
  await expect(fetchPlan()).rejects.toBe(failure);
});

test('creates a plan with the web payload and stops via the bodyless endpoint', async () => {
  request.mockImplementation(async (_path, options) =>
    options.schema.parse(options.method === 'DELETE' ? undefined : plan),
  );
  const body = { start_on: plan.start_on, actions: [action] };
  await expect(createPlan(body)).resolves.toMatchObject({ id });
  expect(request).toHaveBeenLastCalledWith(
    '/insights/plans',
    expect.objectContaining({ method: 'POST', body }),
  );
  await stopPlan();
  expect(request).toHaveBeenLastCalledWith(
    '/insights/plans/current',
    expect.objectContaining({ method: 'DELETE' }),
  );
  await expect(createPlan({ ...body, actions: [] })).rejects.toBeInstanceOf(ContractError);
  expect(request).toHaveBeenCalledTimes(2);
});
