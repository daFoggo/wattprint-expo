import { fireEvent, render, screen } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as WebBrowser from 'expo-web-browser';

import '@/i18n';
import { ApiError } from '@/lib/errors';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import en from '@/i18n/locales/en.json';

import { Settings } from '.';
import { AccountSettings } from './account';
import { HomeSettings } from './home';
import { NotificationSettings } from './notifications';
import { useMockScenarioStore } from '@/stores/mock-scenario-store';
import { householdKeys } from '@/features/household/queries';
import { dailyHome, home, viewerHome } from '@/features/household/mock-data';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/features/profile/components/profile-card', () => ({ ProfileCard: () => null }));

const mockSignOut = jest.fn();
jest.mock('@/features/auth/hooks/use-sign-out', () => ({
  useSignOut: () => ({ mutate: mockSignOut, isPending: false }),
}));

const mockRunAction = jest.fn();
let mockActionResult: { data?: string; isError: boolean } = { isError: false };
jest.mock('@/features/auth/hooks/use-account-action', () => ({
  useAccountAction: () => ({ mutate: mockRunAction, ...mockActionResult }),
}));
const mockDelete = jest.fn();
let mockDeletion: { isError: boolean; error: unknown } = { isError: false, error: null };
jest.mock('@/features/profile/hooks/use-delete-account', () => ({
  useDeleteAccount: () => ({
    mutate: mockDelete,
    reset: jest.fn(),
    isPending: false,
    ...mockDeletion,
  }),
}));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(() => Promise.resolve()) }));
let mockEmail = 'owner@example.com';
jest.mock('@/features/profile/hooks/use-me', () => ({
  useMe: () => ({ data: { email: mockEmail } }),
}));

async function renderSettings(view: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
  });
  // The home comes from the API; these tests pick it with the dev scenario.
  const { scenario } = useMockScenarioStore.getState();
  client.setQueryData(
    householdKeys.home,
    scenario === 'noHome'
      ? null
      : scenario === 'viewer'
        ? viewerHome
        : scenario === 'daily'
          ? dailyHome
          : home,
  );
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>{view}</GluestackUIProvider>
    </QueryClientProvider>,
  );
  return client;
}

afterEach(() => useMockScenarioStore.setState({ scenario: 'normal' }));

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

test('a demo guest gets no invite-code form and no Keycloak account rows', async () => {
  mockEmail = 'abc@guest.wattprint.local';
  useMockScenarioStore.setState({ scenario: 'noHome' });
  await renderSettings(
    <>
      <HomeSettings />
      <AccountSettings />
    </>,
  );
  expect(await screen.findByRole('button', { name: 'Delete account' })).toBeTruthy();
  expect(screen.queryByLabelText('Invite code')).toBeNull();
  expect(
    screen.getByText('Demo guests cannot join a home. Sign in with your own account.'),
  ).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Edit profile' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Two-factor authentication' })).toBeNull();
  mockEmail = 'owner@example.com';
});

test('a failed browser opening on the sessions row shows an error', async () => {
  (WebBrowser.openBrowserAsync as jest.Mock).mockRejectedValueOnce(new Error('no browser'));
  await renderSettings(<AccountSettings />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Sign-in sessions' }));
  expect(await screen.findByText('Could not finish. Try again.')).toBeTruthy();
});

test.each([
  ['Edit profile', 'UPDATE_PROFILE'],
  ['Change password', 'UPDATE_PASSWORD'],
  ['Two-factor authentication', 'CONFIGURE_TOTP'],
])('"%s" starts the Keycloak action %s', async (label, action) => {
  await renderSettings(<AccountSettings />);
  await fireEvent.press(await screen.findByRole('button', { name: label }));
  expect(mockRunAction).toHaveBeenCalledWith(action);
});

test('the sessions row opens the Keycloak account console', async () => {
  await renderSettings(<AccountSettings />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Sign-in sessions' }));
  expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(expect.stringMatching(/\/account\/$/));
});

test.each([
  ['mismatch', 'The browser is signed in as someone else. Sign out there and try again.'],
  ['error', 'Could not finish. Try again.'],
])('an account action that ends in %s says so', async (data, message) => {
  mockActionResult = { data, isError: false };
  await renderSettings(<AccountSettings />);
  expect((await screen.findByText(message)).props.selectable).toBe(true);
  mockActionResult = { isError: false };
});

test('confirming account deletion calls the backend through the hook', async () => {
  await renderSettings(<AccountSettings />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Delete account' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Confirm deletion' }));
  expect(mockDelete).toHaveBeenCalledTimes(1);
});

test.each([
  ['home_has_members', 'Remove other home members first.'],
  ['account_deleting', 'Account deletion in progress'],
  ['account_delete_unavailable', 'Could not delete. Try again.'],
  [undefined, 'Could not delete. Try again.'],
])('a refused deletion (%s) shows its own message', async (code, message) => {
  mockDeletion = { isError: true, error: new ApiError(409, 'x', { detail: 'x', code }) };
  await renderSettings(<AccountSettings />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Delete account' }));
  expect((await screen.findByText(message)).props.selectable).toBe(true);
  mockDeletion = { isError: false, error: null };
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
