import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { billForecastQuery, pastBillsQuery } from '@/features/billing/queries';
import { cohortQuery, dailyStatsQuery, roomDevicesQuery } from '@/features/stats/queries';

import { usePrefetchTabs } from './use-prefetch-tabs';

jest.mock('@/lib/auth/session', () => ({
  apiClient: { request: jest.fn(() => new Promise(() => {})) },
}));

it('waits for Now to have data, then loads the other tabs once', async () => {
  const client = new QueryClient();
  const cached = () => client.getQueryCache().getAll().length;
  const { rerender } = await renderHook(
    ({ ready }: { ready: boolean }) => usePrefetchTabs('home', false, ready),
    {
      initialProps: { ready: false },
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );
  expect(cached()).toBe(0);
  await rerender({ ready: true });
  await rerender({ ready: true });
  expect(cached()).toBe(6);
  // The same keys the tabs read, so they find the data.
  for (const { queryKey } of [
    billForecastQuery(),
    pastBillsQuery(),
    dailyStatsQuery(false),
    roomDevicesQuery(),
    cohortQuery(),
  ]) {
    expect(client.getQueryState(queryKey)).toBeDefined();
  }
  client.clear();
});
