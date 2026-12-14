import { apiClient } from '@/lib/auth/session';
import { setDeviceEvent } from './api';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
const request = jest.mocked(apiClient.request);
const id = '01234567-89ab-4def-a123-456789abcdef';
const ts = '2026-12-10T18:00:00+00:00';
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

beforeEach(() => request.mockReset());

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
