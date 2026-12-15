import { QueryClient } from '@tanstack/react-query';

import { apiClient } from '@/lib/auth/session';
import { alertsKeys, alertsQuery, recentAlertsQuery } from '@/features/alerts/queries';

test('scopes the alert inbox cache by home and detail permission', () => {
  expect(alertsQuery('home', true).queryKey.slice(0, 3)).toEqual(alertsKeys.inbox('home'));
  expect(alertsQuery('home', true).queryKey).not.toEqual(alertsQuery('home', false).queryKey);
  expect(alertsQuery('home', true).queryKey).not.toEqual(alertsQuery('other', true).queryKey);
});

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
const id = 'd456fac8-48dc-4b71-ac23-dae3f7971280';

test('reads only the first five open rows, keeps the API total and shows known daily alerts', async () => {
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
    options.onResponse?.(new Headers({ 'X-Total-Count': '42' }));
    return options.schema.parse([
      { ...row, kind: 'future_kind' },
      { ...row, kind: 'standby_high' },
      { ...row, kind: 'usage_anomaly' },
    ]);
  });
  const query = recentAlertsQuery('home', true);
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  const result = await client.query(query);
  expect(request).toHaveBeenCalledTimes(1);
  expect(request).toHaveBeenCalledWith(
    '/insights/alerts?limit=5&offset=0&status=open',
    expect.anything(),
  );
  expect(result.count).toBe(42);
  expect(result.recent.map(({ kind }) => kind)).toEqual(['standby_high', 'usage_anomaly']);
});
