import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { getPermissionsAsync, requestPermissionsAsync } from 'expo-notifications';
import { router } from 'expo-router';
import { Platform } from 'react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { fetchInbox, markInboxRead } from '@/features/notifications/api';
import { notificationKeys } from '@/features/notifications/queries';
import type { InboxNotification } from '@/features/notifications/schemas';
import { profileKeys } from '@/features/profile/queries';
import { i18n } from '@/i18n';
import { formatVnDayLabel } from '@/lib/format';
import { useAuthStore } from '@/stores/auth-store';
import { usePreferencesStore } from '@/stores/preferences-store';
import { useSnackbarStore } from '@/stores/snackbar-store';

import { NotificationsScreen } from './notifications-screen';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
}));

jest.mock('@/features/notifications/api', () => ({
  fetchInbox: jest.fn(),
  markInboxRead: jest.fn(),
  fetchNotificationPreferences: jest.fn(),
  patchNotificationPreferences: jest.fn(),
}));

const originalOs = Platform.OS;
const originalVersion = Platform.Version;

const owner = {
  id: 'u1',
  email: 'owner@example.com',
  full_name: 'Trần Đình',
};

const sampleRows: InboxNotification[] = [
  {
    id: '2d04044a-24e0-4c66-a2ef-8ba865680343',
    kind: 'alert',
    channel: 'push',
    status: 'SENT',
    title: 'Kỳ này sắp sang bậc 5',
    body: 'Từ 300 kWh mỗi kWh giá 3.050 đ.',
    target: 'bill',
    created_at: new Date().toISOString(),
    sent_at: new Date().toISOString(),
    read_at: null,
  },
  {
    id: '3e15155b-35f1-4d77-b3f0-9cb976791454',
    kind: 'test',
    channel: 'push',
    status: 'SENT',
    title: 'Thông báo chung',
    body: 'Dòng một\nDòng hai chi tiết.',
    target: null,
    created_at: new Date(Date.now() - 3 * 86_400_000).toISOString(),
    sent_at: new Date(Date.now() - 3 * 86_400_000).toISOString(),
    read_at: new Date().toISOString(),
  },
];

async function renderScreen({
  rows,
  guest = false,
  initialExpandedId,
}: {
  rows?: InboxNotification[];
  guest?: boolean;
  initialExpandedId?: string;
} = {}) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  const account = guest
    ? { id: 'g1', email: 'demo@guest.wattprint.local', full_name: null }
    : owner;
  client.setQueryData(profileKeys.me, account);
  useAuthStore.setState({
    status: 'signedIn',
    user: { ...account, is_active: true, roles: guest ? [] : ['user'] },
  });
  if (rows !== undefined) {
    client.setQueryData(notificationKeys.inbox(), rows);
  }
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <NotificationsScreen initialExpandedId={initialExpandedId} />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
  return client;
}

beforeEach(async () => {
  jest.clearAllMocks();
  useSnackbarStore.getState().hide();
  usePreferencesStore.setState({ theme: 'system', language: 'vi', watchPushPrompt: undefined });
  await i18n.changeLanguage('vi');
  Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
  Object.defineProperty(Platform, 'Version', { value: 33, configurable: true });
  jest.mocked(getPermissionsAsync).mockResolvedValue({
    status: 'granted',
    granted: true,
    canAskAgain: true,
    expires: 'never',
  } as Awaited<ReturnType<typeof getPermissionsAsync>>);
  jest.mocked(fetchInbox).mockResolvedValue(sampleRows);
  jest.mocked(markInboxRead).mockResolvedValue(undefined);
});

afterEach(() => {
  useSnackbarStore.getState().hide();
  Object.defineProperty(Platform, 'OS', { value: originalOs, configurable: true });
  Object.defineProperty(Platform, 'Version', { value: originalVersion, configurable: true });
});

it('shows the guest empty state with no header actions, no button and no permission banner', async () => {
  await renderScreen({ guest: true });

  expect(screen.getByText('Nhà mẫu không gửi thông báo')).toBeOnTheScreen();
  expect(screen.queryByText('Bật thông báo để nhận trên máy')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Cài đặt thông báo' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Đánh dấu đã đọc hết' })).toBeNull();
  expect(fetchInbox).not.toHaveBeenCalled();
});

it('shows the empty state with a button to notification settings', async () => {
  await renderScreen({ rows: [] });

  expect(screen.getByText('Chưa có thông báo')).toBeOnTheScreen();
  const settingsButtons = screen.getAllByRole('button', { name: 'Cài đặt thông báo' });
  await fireEvent.press(settingsButtons[settingsButtons.length - 1]);
  expect(router.push).toHaveBeenCalledWith('/settings/notifications');
});

it('shows the permission banner when notifications are off and triggers permission request on "Bật"', async () => {
  jest.mocked(getPermissionsAsync).mockResolvedValue({
    status: 'undetermined',
    granted: false,
    canAskAgain: true,
    expires: 'never',
  } as Awaited<ReturnType<typeof getPermissionsAsync>>);
  jest.mocked(requestPermissionsAsync).mockResolvedValue({
    status: 'granted',
    granted: true,
    canAskAgain: true,
    expires: 'never',
  } as Awaited<ReturnType<typeof requestPermissionsAsync>>);

  await renderScreen({ rows: sampleRows });

  expect(await screen.findByText('Bật thông báo để nhận trên máy')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Bật' }));
  await waitFor(() => expect(requestPermissionsAsync).toHaveBeenCalledTimes(1));
});

it('groups notifications, marks one read and opens its allowed target, and expands null targets inline', async () => {
  await renderScreen({ rows: sampleRows });

  expect(screen.getByRole('header', { name: 'Hôm nay' })).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: 'Trước đó' })).toBeOnTheScreen();
  expect(screen.getAllByTestId('notification-unread-dot')).toHaveLength(1);

  await fireEvent.press(screen.getByRole('button', { name: /Kỳ này sắp sang bậc 5/ }));
  expect(router.push).toHaveBeenCalledWith('/money');
  await waitFor(() => expect(markInboxRead).toHaveBeenCalledWith(sampleRows[0].id));

  const collapsedBody = screen.getByText('Dòng một Dòng hai chi tiết.');
  expect(collapsedBody.props.numberOfLines).toBe(1);
  await fireEvent.press(screen.getByRole('button', { name: /Thông báo chung/ }));
  expect(screen.getByText('Dòng một\nDòng hai chi tiết.').props.numberOfLines).toBeUndefined();
});

it('marks all notifications read and shows confirmation snackbar', async () => {
  const allRead = sampleRows.map((row) => ({
    ...row,
    read_at: row.read_at ?? new Date().toISOString(),
  }));
  jest.mocked(fetchInbox).mockResolvedValue(allRead);
  await renderScreen({ rows: sampleRows });

  await fireEvent.press(screen.getByRole('button', { name: 'Đánh dấu đã đọc hết' }));

  await waitFor(() => expect(markInboxRead).toHaveBeenCalledWith());
  await waitFor(() => expect(useSnackbarStore.getState().message).toBe('Đã đọc hết'));
  expect(screen.queryByTestId('notification-unread-dot')).toBeNull();
});

it('shows the error state and retries when loading the inbox fails', async () => {
  jest.mocked(fetchInbox).mockRejectedValueOnce(new Error('server down'));
  await renderScreen();

  expect(await screen.findByText(/Đã xảy ra lỗi|Something went wrong/i)).toBeOnTheScreen();
  jest.mocked(fetchInbox).mockResolvedValueOnce(sampleRows);
  await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
  expect(await screen.findByText('Kỳ này sắp sang bậc 5')).toBeOnTheScreen();
});

it('supports pull to refresh and reports failures with a snackbar', async () => {
  await renderScreen({ rows: sampleRows });
  jest.mocked(fetchInbox).mockRejectedValueOnce(new Error('offline'));

  await act(async () => {
    screen.getByTestId('notifications-scroll').props.refreshControl.props.onRefresh();
  });

  await waitFor(() => expect(useSnackbarStore.getState().message).toBe('Chưa tải lại được'));
});

it('shows day and month for notifications in the older group', async () => {
  await renderScreen({ rows: sampleRows });

  const olderDate = formatVnDayLabel(sampleRows[1].created_at, 'vi');
  const olderRow = screen.getByRole('button', { name: /Thông báo chung/ });
  expect(olderRow.props.accessibilityLabel).toContain(olderDate);

  const todayDate = formatVnDayLabel(sampleRows[0].created_at, 'vi');
  const todayRow = screen.getByRole('button', { name: /Kỳ này sắp sang bậc 5/ });
  expect(todayRow.props.accessibilityLabel).not.toContain(todayDate);
});

it('expands the new item when initialExpandedId changes on an already-open list', async () => {
  const rows: InboxNotification[] = [
    {
      ...sampleRows[1],
      id: '11111111-1111-4111-8111-111111111111',
      title: 'Thông báo một',
      body: 'Chi tiết một\nDòng hai.',
    },
    {
      ...sampleRows[1],
      id: '22222222-2222-4222-8222-222222222222',
      title: 'Thông báo hai',
      body: 'Chi tiết hai\nDòng hai.',
    },
  ];
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  client.setQueryData(profileKeys.me, owner);
  client.setQueryData(notificationKeys.inbox(), rows);
  useAuthStore.setState({
    status: 'signedIn',
    user: { ...owner, is_active: true, roles: ['user'] },
  });

  const view = await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <NotificationsScreen initialExpandedId={rows[0].id} />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );

  expect(screen.getByText('Chi tiết một\nDòng hai.').props.numberOfLines).toBeUndefined();
  expect(screen.getByText('Chi tiết hai Dòng hai.').props.numberOfLines).toBe(1);

  await view.rerender(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <NotificationsScreen initialExpandedId={rows[1].id} />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );

  expect(screen.getByText('Chi tiết một Dòng hai.').props.numberOfLines).toBe(1);
  expect(screen.getByText('Chi tiết hai\nDòng hai.').props.numberOfLines).toBeUndefined();

  // Collapsing the expanded row stays collapsed on unrelated re-renders with the same prop.
  await fireEvent.press(screen.getByRole('button', { name: /Thông báo hai/ }));
  expect(screen.getByText('Chi tiết hai Dòng hai.').props.numberOfLines).toBe(1);

  await view.rerender(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <NotificationsScreen initialExpandedId={rows[1].id} />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
  expect(screen.getByText('Chi tiết hai Dòng hai.').props.numberOfLines).toBe(1);
});
