import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { billingKeys } from '@/features/billing/queries';
import { viewerHome } from '@/features/household/fixtures';
import { householdKeys } from '@/features/household/queries';
import { i18n } from '@/i18n';
import { apiClient } from '@/lib/auth/session';
import { PlanHistoryScreen as PlanHistory } from '@/screens/plan/plan-history-screen';
import { planRead } from '@/screens/plan/plan-test-fixtures';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), dismissTo: jest.fn() } }));
jest.mock('@/components/charts/line-chart', () => ({ LineChart: () => null }));

test('history values measured savings at the current marginal tiers including VAT', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false, gcTime: Infinity } },
  });
  client.setQueryData(householdKeys.home, viewerHome);
  client.setQueryData(billingKeys.current, {
    vatRate: 0.08,
    tiers: [
      { fromKwh: 0, toKwh: 415, price: 2000 },
      { fromKwh: 415, toKwh: null, price: 3000 },
    ],
  });
  const request = jest.mocked(apiClient.request).mockImplementation(async (_path, options) =>
    options.schema.parse([
      {
        ...planRead,
        status: 'stopped',
        mine: true,
        stopped_at: '2026-12-12T00:00:00Z',
        days: [{ date: '2026-12-11', expected: 13, actual: 5 }],
      },
    ]),
  );
  await i18n.changeLanguage('en');
  try {
    await render(
      <QueryClientProvider client={client}>
        <GluestackUIProvider>
          <PlanHistory />
        </GluestackUIProvider>
      </QueryClientProvider>,
    );
    expect(await screen.findByText('~₫22,680 at today’s tariff')).toBeOnTheScreen();
    expect(screen.getByText('Stopped after 1 day')).toBeOnTheScreen();
  } finally {
    request.mockReset();
    client.clear();
  }
});
