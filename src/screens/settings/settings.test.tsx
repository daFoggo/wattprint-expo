import { fireEvent, render, screen } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import '@/i18n';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import en from '@/i18n/locales/en.json';

import { Settings } from '.';
import { AccountSettings } from './account';
import { HomeSettings } from './home';
import { NotificationSettings } from './notifications';
import { PrivacySettings } from './privacy';
import { PrivacyLog } from './privacy-log';
import { NoHome } from '@/screens/no-home';
import { useMockScenarioStore } from '@/stores/mock-scenario-store';
import { householdKeys } from '@/features/household/queries';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/features/profile/components/profile-card', () => ({ ProfileCard: () => null }));

const mockSignOut = jest.fn();
jest.mock('@/features/auth/hooks/use-sign-out', () => ({
  useSignOut: () => ({ mutate: mockSignOut, isPending: false }),
}));

async function renderSettings(view: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
  });
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>{view}</GluestackUIProvider>
    </QueryClientProvider>,
  );
  return client;
}

afterEach(() => useMockScenarioStore.setState({ scenario: 'normal', wappiConsent: false }));

describe('Settings sign-out', () => {
  it('signs the user out from the sign-out button', async () => {
    await renderSettings(<Settings />);
    await fireEvent.press(screen.getByText(en.settings.signOut));
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });
});

test('the theme selector exposes one checked option and updates when pressed', async () => {
  await renderSettings(<Settings />);
  expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(2); // theme, language
  await fireEvent.press(screen.getByRole('radio', { name: en.settings.themes.dark }));
  expect(screen.getByRole('radio', { name: en.settings.themes.dark, checked: true })).toBeTruthy();
  expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(2);
  expect(screen.getByRole('radio', { name: 'Tiếng Việt' })).toBeTruthy();
});

test('the viewer can join a home and cannot manage its members or account security', async () => {
  useMockScenarioStore.setState({ scenario: 'viewer' });
  await renderSettings(
    <>
      <HomeSettings />
      <AccountSettings />
    </>,
  );
  expect(await screen.findByLabelText('Invite code')).toBeTruthy();
  expect(await screen.findByRole('button', { name: 'Delete account' })).toBeTruthy();
  for (const label of [
    'Create invite code',
    'Edit profile',
    'Change password',
    'Two-factor authentication',
    'Sign-in sessions',
  ]) {
    expect(screen.queryByRole('button', { name: label })).toBeNull();
  }
});

test('rejects a wrong invite with selectable text and accepts the demo code', async () => {
  useMockScenarioStore.setState({ scenario: 'noHome' });
  const client = await renderSettings(<NoHome />);
  const field = screen.getByLabelText('Invite code');
  await fireEvent.changeText(field, 'WRONG1');
  await fireEvent.press(screen.getByRole('button', { name: 'Join home' }));
  expect((await screen.findByText('Invalid invite code.')).props.selectable).toBe(true);
  await fireEvent.changeText(field, 'DEMO01');
  await fireEvent.press(screen.getByRole('button', { name: 'Join home' }));
  expect(client.getQueryData(householdKeys.home)).toMatchObject({ role: 'member' });
  expect(useMockScenarioStore.getState().scenario).toBe('noHome');
});

test('choosing a demo home updates the active home without changing the scenario', async () => {
  useMockScenarioStore.setState({ scenario: 'noHome' });
  const client = await renderSettings(<NoHome />);
  await fireEvent.press(screen.getByRole('button', { name: 'View a demo home' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'REFIT House 2' }));
  expect(client.getQueryData(householdKeys.home)).toMatchObject({
    name: 'REFIT House 2',
    role: 'viewer',
    isDemo: true,
  });
  expect(useMockScenarioStore.getState().scenario).toBe('noHome');
});

test('removing a member only updates the list after confirmation', async () => {
  await renderSettings(<HomeSettings />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Remove Minh Anh' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByText('Minh Anh')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Remove Minh Anh' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Confirm removal' }));
  expect(screen.queryByText('Minh Anh')).toBeNull();
});

test('account deletion reports the owner conflict after confirmation', async () => {
  await renderSettings(<AccountSettings />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Delete account' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Confirm deletion' }));
  expect((await screen.findByText('Remove other home members first.')).props.selectable).toBe(true);
});

test('account deletion for a viewer reaches the pending state', async () => {
  useMockScenarioStore.setState({ scenario: 'viewer' });
  await renderSettings(<AccountSettings />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Delete account' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Confirm deletion' }));
  expect(await screen.findByText('Account deletion in progress')).toBeTruthy();
});

test('toggles Wappi consent in the shared store', async () => {
  await renderSettings(<PrivacySettings />);
  await fireEvent.press(await screen.findByRole('switch', { name: 'Wappi', checked: false }));
  expect(useMockScenarioStore.getState().wappiConsent).toBe(true);
  expect(screen.getByRole('switch', { name: 'Wappi', checked: true })).toBeTruthy();
});

test('the empty disclosure log has an empty state', async () => {
  useMockScenarioStore.setState({ scenario: 'empty' });
  await renderSettings(<PrivacyLog />);
  expect(await screen.findByRole('header', { name: 'No disclosures yet' })).toBeTruthy();
});

test('erasing all electricity history requires confirmation', async () => {
  await renderSettings(<PrivacySettings />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Erase electricity history' }));
  await fireEvent.press(screen.getByRole('tab', { name: 'All history' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  expect(screen.queryByText('Electricity history erased.')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Confirm erasure' }));
  expect(await screen.findByText('Electricity history erased.')).toBeTruthy();
});

test('email permission enables the mail categories', async () => {
  await renderSettings(<NotificationSettings />);
  expect(
    await screen.findByRole('switch', { name: 'Weekly summary', disabled: true }),
  ).toBeTruthy();
  await fireEvent.press(screen.getByRole('switch', { name: 'Allow email', checked: false }));
  await fireEvent.press(
    await screen.findByRole('switch', { name: 'Weekly summary', disabled: false }),
  );
  expect(await screen.findByRole('switch', { name: 'Weekly summary', checked: true })).toBeTruthy();
});

test('a past date is required before erasing part of the history', async () => {
  await renderSettings(<PrivacySettings />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Erase electricity history' }));
  await fireEvent.changeText(screen.getByLabelText('Date (YYYY-MM-DD)'), '2027-01-01');
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  expect(screen.getByText('Enter a past date, YYYY-MM-DD.').props.selectable).toBe(true);
  expect(screen.queryByRole('button', { name: 'Confirm erasure' })).toBeNull();
});

test('a viewer cannot erase the home history', async () => {
  useMockScenarioStore.setState({ scenario: 'viewer' });
  await renderSettings(<PrivacySettings />);
  expect(await screen.findByRole('button', { name: 'Delete Wappi conversations' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Erase electricity history' })).toBeNull();
});
