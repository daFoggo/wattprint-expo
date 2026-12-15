import { render } from '@testing-library/react-native';

import { i18n } from '@/i18n';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import * as pullRefresh from '@/hooks/use-pull-refresh';
import { PlanPage } from '@/screens/plan/components/plan-page';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));

test('a plan page with no refresh tasks keeps the same empty task list on rerender', async () => {
  await i18n.changeLanguage('en');
  const refresh = jest.spyOn(pullRefresh, 'usePullRefresh');
  try {
    const page = (title: string) => (
      <GluestackUIProvider>
        <PlanPage title={title}>{null}</PlanPage>
      </GluestackUIProvider>
    );
    const { rerender } = await render(page('First title'));
    const tasks = refresh.mock.lastCall?.[0];
    expect(tasks).toEqual([]);

    await rerender(page('Updated title'));
    expect(refresh.mock.lastCall?.[0]).toBe(tasks);
  } finally {
    refresh.mockRestore();
  }
});
