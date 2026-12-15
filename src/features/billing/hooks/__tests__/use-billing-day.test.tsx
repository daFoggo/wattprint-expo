import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { billingKeys } from '@/features/billing/queries';
import { createTestQueryClient } from '@/test/render';
import { useBillingCycleRefresh } from '@/features/billing/hooks/use-billing-day';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));

describe('useBillingCycleRefresh', () => {
  const keys = [
    billingKeys.current,
    billingKeys.forecast,
    billingKeys.deviceForecasts,
    billingKeys.past,
  ];

  async function run(today: string, periodEnd?: string) {
    const client = createTestQueryClient();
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
