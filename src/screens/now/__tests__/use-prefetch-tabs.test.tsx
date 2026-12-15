import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { devicesQuery } from '@/features/devices/queries';
import { billForecastQuery, pastBillsQuery } from '@/features/billing/queries';
import { cohortQuery, dailyStatsQuery } from '@/features/energy/queries';
import { home } from '@/features/household/fixtures';
import { useSetActiveHome } from '@/features/household/hooks/use-set-active-home';
import { createTestQueryClient } from '@/test/render';
import { usePrefetchTabs } from '@/screens/now/use-prefetch-tabs';

jest.mock('@/lib/auth/session', () => ({
  apiClient: { request: jest.fn(() => new Promise(() => {})) },
}));

it('waits for Now to have data, then loads the other tabs once', async () => {
  const client = createTestQueryClient();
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
    dailyStatsQuery('home', false),
    devicesQuery(),
    cohortQuery('home'),
  ]) {
    expect(client.getQueryState(queryKey)).toBeDefined();
  }
  client.clear();
});

it('clears the old home figures and prefetches under the new home keys', async () => {
  const client = createTestQueryClient();
  const next = { ...home, id: 'next-home' };
  const oldDaily = dailyStatsQuery(home.id, false).queryKey;
  client.setQueryData(oldDaily, { now: 0, byDay: false, days: [], baseline: [], today: null });

  const { result, rerender } = await renderHook(
    ({ homeId }: { homeId: string }) => {
      usePrefetchTabs(homeId, false, true);
      return useSetActiveHome();
    },
    {
      initialProps: { homeId: home.id },
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );

  await act(() => result.current(next));
  await rerender({ homeId: next.id });

  expect(client.getQueryData(oldDaily)).toBeUndefined();
  expect(client.getQueryState(dailyStatsQuery(next.id, false).queryKey)).toBeDefined();
  expect(client.getQueryState(cohortQuery(next.id).queryKey)).toBeDefined();
  client.clear();
});
