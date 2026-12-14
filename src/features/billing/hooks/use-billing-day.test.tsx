import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { billingKeys } from '@/features/billing/queries';

import { useBillingCycleRefresh, useVietnamDay } from './use-billing-day';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));

test('updates the Vietnam calendar day while the screen remains mounted', async () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-12-14T16:59:59.000Z'));
  try {
    const { result, unmount } = await renderHook(() => useVietnamDay());
    expect(result.current).toBe('2026-12-14');
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1000);
    });
    expect(result.current).toBe('2026-12-15');
    await unmount();
  } finally {
    jest.useRealTimers();
  }
});

describe('useBillingCycleRefresh', () => {
  const keys = [
    billingKeys.current,
    billingKeys.forecast,
    billingKeys.deviceForecasts,
    billingKeys.past,
  ];

  async function run(today: string, periodEnd?: string) {
    const client = new QueryClient();
    for (const key of keys) client.setQueryData(key, { stale: false });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { unmount } = await renderHook(() => useBillingCycleRefresh(today, periodEnd), {
      wrapper,
    });
    const invalid = keys.map((key) => client.getQueryState(key)?.isInvalidated);
    await unmount();
    return invalid;
  }

  test('refreshes the bill, forecasts and past bills once the cycle has ended', async () => {
    expect(await run('2026-12-15', '2026-12-14')).toEqual([true, true, true, true]);
  });

  test('leaves them alone inside the cycle or before the bill loads', async () => {
    expect(await run('2026-12-14', '2026-12-14')).toEqual([false, false, false, false]);
    expect(await run('2026-12-15')).toEqual([false, false, false, false]);
  });
});
