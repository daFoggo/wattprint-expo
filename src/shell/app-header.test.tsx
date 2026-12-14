import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { home } from '@/features/household/fixtures';
import { householdKeys } from '@/features/household/queries';
import { notificationKeys } from '@/features/notifications/queries';
import type { InboxNotification } from '@/features/notifications/schemas';
import { profileKeys } from '@/features/profile/queries';
import { i18n } from '@/i18n';
import { apiClient } from '@/lib/auth/session';
import { useAuthStore } from '@/stores/auth-store';

import { AppHeader, InboxButton, SettingsAvatarButton } from './app-header';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

function makeClient(inbox: InboxNotification[] = []) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(profileKeys.me, {
    id: 'u1',
    email: 'dinh@example.com',
    full_name: 'Trần Đình',
  });
  client.setQueryData(notificationKeys.inbox(), inbox);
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

  it('shows the inbox button with an unread dot when unread notifications exist and opens /notifications', async () => {
    const unreadRow: InboxNotification = {
      id: '2d04044a-24e0-4c66-a2ef-8ba865680343',
      kind: 'alert',
      channel: 'push',
      status: 'SENT',
      title: 'Sắp lên bậc 5',
      body: 'Còn 2 ngày',
      target: 'bill',
      created_at: '2026-12-11T10:00:00Z',
      sent_at: '2026-12-11T10:00:01Z',
      read_at: null,
    };
    const client = makeClient([unreadRow]);
    await render(
      <QueryClientProvider client={client}>
        <GluestackUIProvider>
          <AppHeader />
        </GluestackUIProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByTestId('inbox-unread-dot')).toBeOnTheScreen();
    await fireEvent.press(
      screen.getByRole('button', { name: i18n.t('header.notificationsUnread') }),
    );
    expect(router.push).toHaveBeenCalledWith('/notifications');
  });

  it('hides the unread dot when all notifications are read', async () => {
    const readRow: InboxNotification = {
      id: '2d04044a-24e0-4c66-a2ef-8ba865680343',
      kind: 'weekly',
      channel: 'push',
      status: 'SENT',
      title: 'Tóm tắt tuần',
      body: 'Tuần qua dùng 40 kWh',
      target: 'stats',
      created_at: '2026-12-11T10:00:00Z',
      sent_at: '2026-12-11T10:00:01Z',
      read_at: '2026-12-11T10:05:00Z',
    };
    const client = makeClient([readRow]);
    await render(
      <QueryClientProvider client={client}>
        <GluestackUIProvider>
          <InboxButton />
        </GluestackUIProvider>
      </QueryClientProvider>,
    );

    expect(screen.queryByTestId('inbox-unread-dot')).toBeNull();
    expect(screen.getByRole('button', { name: i18n.t('header.notifications') })).toBeOnTheScreen();
  });

  it('skips inbox fetching and hides the unread dot for demo guests', async () => {
    const guestClient = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
    });
    const guestMe = { id: 'g1', email: 'demo@guest.wattprint.local', full_name: null };
    guestClient.setQueryData(profileKeys.me, guestMe);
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
      <QueryClientProvider client={guestClient}>
        <GluestackUIProvider>
          <InboxButton />
        </GluestackUIProvider>
      </QueryClientProvider>,
    );

    expect(screen.queryByTestId('inbox-unread-dot')).toBeNull();
    expect(apiClient.request).not.toHaveBeenCalled();
  });
});
