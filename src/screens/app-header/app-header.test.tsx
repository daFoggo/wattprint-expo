import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { home } from '@/features/household/mock-data';
import { householdKeys } from '@/features/household/queries';
import { profileKeys } from '@/features/profile/queries';
import { i18n } from '@/i18n';
import { apiClient } from '@/lib/session';
import { useAuthStore } from '@/stores/auth-store';

import { AppHeader, SettingsAvatarButton } from './index';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

function makeClient() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(profileKeys.me, {
    id: 'u1',
    email: 'dinh@example.com',
    full_name: 'Trần Đình',
  });
  return client;
}

beforeEach(async () => {
  jest.clearAllMocks();
  await i18n.changeLanguage('vi');
  jest.mocked(apiClient.request).mockResolvedValue({
    id: 'u1',
    email: 'dinh@example.com',
    full_name: 'Trần Đình',
  });
  useAuthStore.setState({
    user: {
      id: 'u1',
      email: 'dinh@example.com',
      full_name: 'Trần Đình',
      is_active: true,
      roles: ['user'],
    },
  });
});

describe('AppHeader', () => {
  it('shows the home name, user initials, and navigates to /settings when avatar is pressed', async () => {
    const client = makeClient();
    await render(
      <QueryClientProvider client={client}>
        <GluestackUIProvider>
          <AppHeader />
        </GluestackUIProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByText(home.name)).toBeTruthy();
    expect(screen.getByText('TĐ')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: i18n.t('header.settings') }));
    expect(router.push).toHaveBeenCalledWith('/settings');
  });

  it('renders the large tab title under the bar when title is provided', async () => {
    const client = makeClient();
    await render(
      <QueryClientProvider client={client}>
        <GluestackUIProvider>
          <AppHeader title="Thống kê" />
        </GluestackUIProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByRole('header', { name: 'Thống kê' })).toBeTruthy();
  });

  it('uses guest initials when signed in as a demo guest', async () => {
    const guestMe = {
      id: 'g1',
      email: 'demo@guest.wattprint.local',
      full_name: null,
    };
    jest.mocked(apiClient.request).mockResolvedValue(guestMe);
    const client = makeClient();
    client.setQueryData(profileKeys.me, guestMe);
    useAuthStore.setState({
      user: {
        id: 'g1',
        email: 'demo@guest.wattprint.local',
        full_name: null,
        is_active: true,
        roles: [],
      },
    });

    await render(
      <QueryClientProvider client={client}>
        <GluestackUIProvider>
          <SettingsAvatarButton />
        </GluestackUIProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByText('KH')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: i18n.t('header.settings') }));
    expect(router.push).toHaveBeenCalledWith('/settings');
  });
});
