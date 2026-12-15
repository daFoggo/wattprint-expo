import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { billingKeys } from '@/features/billing/queries';
import { viewerHome } from '@/features/household/fixtures';
import { householdKeys } from '@/features/household/queries';
import { planKeys } from '@/features/plan/queries';
import { i18n } from '@/i18n';
import { apiClient } from '@/lib/auth/session';
import { toPlanRecord, planRecordReadSchema } from '@/features/plan/schemas';
import { planId, planRead } from '@/screens/plan/plan-test-fixtures';
import { PlanDetailScreen } from '@/screens/plan/plan-detail-screen';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), dismissTo: jest.fn() } }));
jest.mock('@/components/charts/line-chart', () => ({ LineChart: () => null }));

test('detail renders a history placeholder while loading the record and replaces it with the server result', async () => {
  const date = jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-11T05:00:00Z'));
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false, gcTime: Infinity } },
  });
  const historyRow = {
    ...planRead,
    status: 'stopped',
    mine: false,
    stopped_at: '2026-12-12T00:00:00Z',
  };
  client.setQueryData(householdKeys.home, viewerHome);
  client.setQueryData(billingKeys.current, null);
  client.setQueryData(planKeys.history(viewerHome.id), [
    toPlanRecord(planRecordReadSchema.parse(historyRow)),
  ]);
  let reply = () => {};
  const pending = new Promise<void>((resolve) => {
    reply = resolve;
  });
  const request = jest.mocked(apiClient.request).mockImplementation(async (_path, options) => {
    await pending;
    return options.schema.parse({ ...historyRow, mine: true });
  });
  await i18n.changeLanguage('en');
  try {
    await render(
      <QueryClientProvider client={client}>
        <GluestackUIProvider>
          <PlanDetailScreen id={planId} />
        </GluestackUIProvider>
      </QueryClientProvider>,
    );
    expect(screen.getByText("Home owner's plan")).toBeOnTheScreen();
    expect(screen.getByText(/Stopped after 1 day/)).toBeOnTheScreen();
    reply();
    await waitFor(() => expect(screen.queryByText("Home owner's plan")).toBeNull());
  } finally {
    date.mockRestore();
    request.mockReset();
    client.clear();
  }
});
