import { QueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/session';
import { recentAlertsQuery } from './queries';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));
const id = 'd456fac8-48dc-4b71-ac23-dae3f7971280';

test('loads open alerts, skipping unrecognized types and daily-restricted power alerts', async () => {
  const row = {
    id,
    status: 'open',
    severity: 'warning',
    ts: '2026-12-11T00:00:00Z',
    device: null,
    payload: {},
  };
  const request = jest.mocked(apiClient.request);
  request.mockImplementation(async (_path, options) => {
    options.onResponse?.(new Headers({ 'X-Total-Count': '3' }));
    return options.schema.parse([
      { ...row, kind: 'future_kind' },
      { ...row, kind: 'standby_high' },
      { ...row, kind: 'usage_anomaly' },
    ]);
  });
  const query = recentAlertsQuery('home', true);
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  const result = await client.query(query);
  expect(request).toHaveBeenCalledWith(expect.stringContaining('status=open'), expect.anything());
  expect(result.count).toBe(1);
  expect(result.recent.map(({ kind }) => kind)).toEqual(['usage_anomaly']);
});
