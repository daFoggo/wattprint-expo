import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { home } from '@/test/fixtures/household';
import { householdKeys } from '@/features/household/queries';
import { notificationKeys } from '@/features/notifications/queries';
import type { InboxNotification } from '@/features/notifications/schemas';
import { profileKeys } from '@/features/profile/queries';
import { i18n } from '@/i18n';
import { apiClient } from '@/lib/auth/session';
import { useAuthStore } from '@/stores/auth-store';
import { createTestQueryClient, renderWithProviders } from '@/test/render';
import { AppHeader, InboxButton, SettingsAvatarButton } from '@/screens/layout/app-header';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

function makeClient(inbox: InboxNotification[] = []) {
  const client = createTestQueryClient({ staleTime: Infinity });
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(profileKeys.me, {
    id: 'u1',
    email: 'dinh@example.com',
    fullName: 'Trần Đình',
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
    fullName: 'Trần Đình',
  });
  useAuthStore.setState({
    user: {
      id: 'u1',
      email: 'dinh@example.com',
      fullName: 'Trần Đình',
      isActive: true,
      roles: ['user'],
    },
  });
});

describe('AppHeader', () => {
  it('shows the home name, user initials, and navigates to /settings when avatar is pressed', async () => {
    const client = makeClient();
    await renderWithProviders(<AppHeader />, client);

    expect(screen.getByText(home.name)).toBeTruthy();
    expect(screen.getByText('TĐ')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: i18n.t('header.settings') }));
    expect(router.push).toHaveBeenCalledWith('/settings');
  });

  it('renders the large tab title under the bar when title is provided', async () => {
    const client = makeClient();
    await renderWithProviders(<AppHeader title="Thống kê" />, client);

    expect(screen.getByRole('header', { name: 'Thống kê' })).toBeTruthy();
  });

  it('uses guest initials when signed in as a demo guest', async () => {
    const guestMe = {
      id: 'g1',
      email: 'demo@guest.wattprint.local',
      fullName: null,
    };
    jest.mocked(apiClient.request).mockResolvedValue(guestMe);
    const client = makeClient();
    client.setQueryData(profileKeys.me, guestMe);
    useAuthStore.setState({
      user: {
        id: 'g1',
        email: 'demo@guest.wattprint.local',
        fullName: null,
        isActive: true,
        roles: [],
      },
    });

    await renderWithProviders(<SettingsAvatarButton />, client);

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
      conversationId: null,
      createdAt: '2026-12-11T10:00:00Z',
      sentAt: '2026-12-11T10:00:01Z',
      readAt: null,
    };
    const client = makeClient([unreadRow]);
    await renderWithProviders(<AppHeader />, client);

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
      conversationId: null,
      createdAt: '2026-12-11T10:00:00Z',
      sentAt: '2026-12-11T10:00:01Z',
      readAt: '2026-12-11T10:05:00Z',
    };
    const client = makeClient([readRow]);
    await renderWithProviders(<InboxButton />, client);

    expect(screen.queryByTestId('inbox-unread-dot')).toBeNull();
    expect(screen.getByRole('button', { name: i18n.t('header.notifications') })).toBeOnTheScreen();
  });

  it('skips inbox fetching and hides the unread dot for demo guests', async () => {
    const guestClient = createTestQueryClient({ staleTime: Infinity });
    const guestMe = { id: 'g1', email: 'demo@guest.wattprint.local', fullName: null };
    guestClient.setQueryData(profileKeys.me, guestMe);
    useAuthStore.setState({
      user: {
        id: 'g1',
        email: 'demo@guest.wattprint.local',
        fullName: null,
        isActive: true,
        roles: [],
      },
    });
    await renderWithProviders(<InboxButton />, guestClient);

    expect(screen.queryByTestId('inbox-unread-dot')).toBeNull();
    expect(apiClient.request).not.toHaveBeenCalled();
  });
});
