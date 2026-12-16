import { screen } from '@testing-library/react-native';

import { alertsKeys } from '@/features/alerts/queries';
import { householdKeys } from '@/features/household/queries';
import { i18n } from '@/i18n';
import { AlertsScreen } from '@/screens/alerts/alerts-screen';
import { createTestQueryClient, renderWithProviders } from '@/test/render';

jest.mock('@/lib/auth/session', () => ({
  apiClient: { request: jest.fn(() => new Promise(() => {})) },
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const home = { id: 'home', role: 'owner', detail: 'hourly' };

test('an empty tab offers one way to add an alert', async () => {
  const client = createTestQueryClient();
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(alertsKeys.list(home.id, false), {
    pages: [{ alerts: [], rowCount: 0, total: 0 }],
    pageParams: [0],
  });
  await renderWithProviders(<AlertsScreen />, client);
  expect(screen.getByRole('button', { name: i18n.t('alerts.setAlert') })).toBeTruthy();
  expect(screen.queryByRole('button', { name: i18n.t('alerts.add.title') })).toBeNull();
});
