import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { viewerHome } from '@/features/household/fixtures';
import { householdKeys } from '@/features/household/queries';
import { planKeys } from '@/features/plan/queries';
import { i18n } from '@/i18n';
import { apiClient } from '@/lib/auth/session';
import { CurrentPlanScreen as CurrentPlan } from '@/screens/plan/current-plan-screen';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), dismissTo: jest.fn() } }));
jest.mock('@/components/charts/line-chart', () => ({ LineChart: () => null }));

test('empty plan shows a sample preview and keeps the create button pressable', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false, gcTime: Infinity } },
  });
  const home = { ...viewerHome, detail: 'daily' };
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(planKeys.current(home.id), null);
  const request = jest
    .mocked(apiClient.request)
    .mockRejectedValue(new Error('Unexpected API call'));
  await i18n.changeLanguage('en');
  try {
    await render(
      <QueryClientProvider client={client}>
        <GluestackUIProvider>
          <CurrentPlan />
        </GluestackUIProvider>
      </QueryClientProvider>,
    );
    expect(await screen.findByRole('header', { name: i18n.t('plan.empty') })).toBeOnTheScreen();
    expect(screen.getByTestId('preview-sample')).toBeOnTheScreen();
    expect(request).not.toHaveBeenCalled();
    expect(client.getQueryCache().findAll({ queryKey: ['devices'] })).toEqual([]);
    // No plan is not missing data: the hint points at the button, not at waiting.
    expect(screen.getByText('Make a plan to track progress like this')).toBeOnTheScreen();
    expect(screen.queryByText(i18n.t('states.previewHint'))).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: i18n.t('plan.create') }));
    expect(router.push).toHaveBeenCalledWith('/plan/new');
  } finally {
    request.mockReset();
    client.clear();
  }
});
