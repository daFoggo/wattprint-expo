import { QueryClient } from '@tanstack/react-query';
import type { z } from 'zod';

import { ContractError } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';
import {
  cancelWatch,
  createWatch,
  fetchAlerts,
  fetchWatches,
  markSeen,
  sendFeedback,
  setDeviceEvent,
} from '@/features/alerts/api';
import { deviceAlertsQuery, nextAlertOffset } from '@/features/alerts/queries';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
const request = jest.mocked(apiClient.request);
const id = '01234567-89ab-4def-a123-456789abcdef';
const ts = '2026-12-10T18:00:00+00:00';
const alert = {
  id,
  kind: 'watch_hit',
  severity: 'info',
  status: 'open',
  ts,
  resolved_at: null,
  device: null,
  payload: { repeat: true },
};
const watch = {
  id,
  label: 'Daily',
  metric: 'today_kwh',
  device_id: null,
  op: 'gt',
  threshold: '1.2',
  unit: 'kwh',
  status: 'active',
  repeat: true,
  last_value: null,
  last_checked_at: null,
  fired_at: null,
  ends_at: ts,
};
const create = {
  metric: 'today_kwh',
  label: 'Daily',
  op: 'gt',
  threshold: 1.2,
  repeat: true,
} as const;

function reply(body: unknown, total?: string) {
  request.mockImplementationOnce(async (_path, opts) => {
    opts.onResponse?.(new Headers(total ? { 'X-Total-Count': total } : {}));
    return (opts.schema as z.ZodType).parse(body);
  });
}

beforeEach(() => request.mockReset());

it('paginates by raw rows and omits unknown alert kinds without losing known alerts', async () => {
  reply([alert, { ...alert, kind: 'future_kind' }], '30');
  const page = await fetchAlerts(20);
  expect(request.mock.calls[0]?.[0]).toBe('/insights/alerts?limit=20&offset=20');
  expect(page.alerts).toMatchObject([{ id, ts: Date.parse(ts), feedback: null }]);
  expect(nextAlertOffset(page, 20)).toBe(22);
  expect(nextAlertOffset({ ...page, total: 22 }, 20)).toBeUndefined();
});

it('treats a missing total as a broken response contract', async () => {
  reply([]);
  await expect(fetchAlerts(0)).rejects.toBeInstanceOf(ContractError);
});

const anomaly = {
  ...alert,
  kind: 'device_anomaly',
  status: 'acknowledged',
  device: { id, name: 'Washer', type: 'washing_machine' },
  payload: { signal: 'daily', value: 6, usual: 2, excess_vnd: 12000 },
};

it('returns every matching device anomaly on the first inbox page, including cleared ones', async () => {
  reply([alert, anomaly, { ...anomaly, status: 'resolved' }, { ...anomaly, device: null }], '20');
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  await expect(client.query(deviceAlertsQuery('home', id))).resolves.toMatchObject([
    { status: 'acknowledged' },
    { status: 'resolved' },
  ]);
  expect(request.mock.calls.map(([path]) => path)).toEqual(['/insights/alerts?limit=20&offset=0']);
});

it('uses the write methods and accepts the documented empty responses', async () => {
  for (let i = 0; i < 3; i++) reply(undefined);
  await markSeen(id);
  await sendFeedback({ id, verdict: 'useful' });
  await cancelWatch(id);
  expect(request.mock.calls.map(([path, opts]) => [path, opts.method, opts.body])).toEqual([
    [`/insights/alerts/${id}`, 'PATCH', { status: 'acknowledged' }],
    [`/insights/alerts/${id}/feedback`, 'POST', { verdict: 'useful' }],
    [`/insights/watches/${id}`, 'DELETE', undefined],
  ]);
});

it('maps decimal strings and nullable watch readings, and validates saves', async () => {
  reply([watch]);
  await expect(fetchWatches()).resolves.toMatchObject([
    { threshold: 1.2, lastValue: null, endsAt: Date.parse(ts) },
  ]);
  reply({ ...watch, value_now: '1' });
  await expect(createWatch(create)).resolves.toMatchObject({ id, threshold: 1.2 });
  expect(request).toHaveBeenLastCalledWith(
    '/insights/watches',
    expect.objectContaining({ method: 'POST', body: create }),
  );
  await expect(createWatch({ ...create, label: '' })).rejects.toBeInstanceOf(ContractError);
  expect(request).toHaveBeenCalledTimes(2);
});

const event = {
  id,
  label: 'Washer',
  metric: 'device_on',
  device_id: id,
  op: 'gt',
  threshold: '0',
  unit: '',
  status: 'active',
  repeat: true,
  last_value: null,
  last_checked_at: null,
  fired_at: null,
  ends_at: ts,
};

it('replaces all active rules for the same device and event when enabling again', async () => {
  const duplicateId = '01234567-89ab-4def-a123-456789abcdee';
  request.mockImplementationOnce(async (_path, opts) =>
    opts.schema.parse([event, { ...event, id: duplicateId }, { ...event, metric: 'device_off' }]),
  );
  request.mockResolvedValueOnce(undefined).mockResolvedValueOnce(undefined);
  request.mockImplementationOnce(async (_path, opts) =>
    opts.schema.parse({ ...event, value_now: null }),
  );
  await setDeviceEvent({ deviceId: id, metric: 'device_on', enabled: true, label: 'Washer' });
  expect(request.mock.calls.map(([path, opts]) => [path, opts.method])).toEqual([
    ['/insights/watches', undefined],
    [`/insights/watches/${id}`, 'DELETE'],
    [`/insights/watches/${duplicateId}`, 'DELETE'],
    ['/insights/watches', 'POST'],
  ]);
});

it('cancels the matching watches when turning an event off', async () => {
  request.mockImplementationOnce(async (_path, opts) =>
    opts.schema.parse([event, { ...event, metric: 'device_off' }]),
  );
  request.mockResolvedValueOnce(undefined);
  await setDeviceEvent({ deviceId: id, metric: 'device_on', enabled: false, label: 'Washer' });
  expect(request).toHaveBeenCalledTimes(2);
  expect(request).toHaveBeenLastCalledWith(
    `/insights/watches/${id}`,
    expect.objectContaining({ method: 'DELETE' }),
  );
});
