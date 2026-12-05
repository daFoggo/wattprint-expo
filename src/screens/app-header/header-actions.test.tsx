import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import '@/i18n';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { alertsQuery } from '@/features/alerts/queries';
import type { Me } from '@/features/profile/schemas';
import mockEn from '@/i18n/locales/areas/mock.en.json';

import { HeaderActions } from './header-actions';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

let mockMe: Me;
jest.mock('@/features/profile/hooks/use-me', () => ({ useMe: () => ({ data: mockMe }) }));

async function renderActions(seen: boolean, name: string | null) {
  mockMe = { id: 'me', email: 'minh@example.com', full_name: name, is_active: true, roles: [] };
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, gcTime: Infinity } },
  });
  client.setQueryData(alertsQuery().queryKey, {
    alerts: [
      {
        id: 'one',
        kind: 'tier',
        title: 'Sang bậc',
        at: '2026-12-05',
        seen,
        deviceId: null,
        feedback: null,
      },
    ],
    watches: [],
  });
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <HeaderActions />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
}

test('shows an unread indicator and opens alerts and settings from labelled buttons', async () => {
  await renderActions(false, 'Minh Anh');
  expect(screen.getByTestId('unread-alert-indicator')).toBeTruthy();
  expect(screen.getByText('MA')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: mockEn.alerts }));
  await fireEvent.press(screen.getByRole('button', { name: mockEn.profile }));
  expect(router.push).toHaveBeenNthCalledWith(1, '/alerts');
  expect(router.push).toHaveBeenNthCalledWith(2, '/settings');
});

test('hides the dot for read alerts and uses the initial from the email without a name', async () => {
  await renderActions(true, null);
  expect(screen.queryByTestId('unread-alert-indicator')).toBeNull();
  expect(screen.getByText('M')).toBeTruthy();
});
