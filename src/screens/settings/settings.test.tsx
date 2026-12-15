import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { fetchCurrentHome, fetchMembers } from '@/features/household/api';
import { householdKeys } from '@/features/household/queries';
import type { Home, Member } from '@/features/household/schemas';
import { useSignOut } from '@/features/auth/hooks/use-sign-out';
import { fetchMe } from '@/features/profile/api';
import { profileKeys } from '@/lib/profile-keys';
import type { Me } from '@/features/profile/schemas';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { useAuthStore } from '@/stores/auth-store';
import { usePreferencesStore } from '@/stores/preferences-store';

import { SettingsScreen } from './settings-screen';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));

jest.mock('@/features/profile/hooks/use-my-picture', () => ({ useMyPicture: () => null }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
}));

jest.mock('@/features/auth/hooks/use-sign-out', () => ({
  useSignOut: jest.fn(),
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '2.0.0' } },
}));

jest.mock('@/features/profile/api', () => ({
  fetchMe: jest.fn(),
  deleteMe: jest.fn(),
}));

jest.mock('@/features/household/api', () => ({
  fetchCurrentHome: jest.fn(),
  fetchMembers: jest.fn(),
  fetchDemoHomes: jest.fn(),
  fetchProvinces: jest.fn(),
}));

const sampleMe: Me = {
  id: 'u1',
  email: 'dinh@example.com',
  full_name: 'Trần Đình',
  is_active: true,
  roles: ['user'],
};

const guestMe: Me = {
  id: 'g1',
  email: 'demo-1@guest.wattprint.local',
  full_name: 'Guest',
  is_active: true,
  roles: ['user'],
};

const sampleHome: Home = {
  id: 'h1',
  name: 'Nhà Cầu Giấy',
  role: 'owner',
  detail: 'hourly',
  isDemo: false,
  province: 'HN',
  profile: { type: 'apartment', area: 72, occupants: 3, billingDay: 5 },
};

const sampleMembers: Member[] = [
  { id: 'u1', name: 'Trần Đình', email: null, role: 'owner', detail: 'hourly' },
  { id: 'u2', name: 'Nguyễn Mai', email: null, role: 'member', detail: 'hourly' },
  { id: 'u3', name: 'Trần An', email: null, role: 'member', detail: 'hourly' },
];

function renderSettings(client?: QueryClient) {
  const queryClient =
    client ??
    new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    });
  return render(
    <QueryClientProvider client={queryClient}>
      <GluestackUIProvider>
        <SettingsScreen />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  onlineManager.setOnline(true);
  useAuthStore.getState().setSignedIn(sampleMe);
  usePreferencesStore.getState().setTheme('system');
  usePreferencesStore.getState().setLanguage('vi');
  await i18n.changeLanguage('vi');
  jest.mocked(useSignOut).mockReturnValue({ mutate: jest.fn(), isPending: false } as never);
});

describe('SettingsScreen', () => {
  it('lets a demo guest sign out from the hub', async () => {
    const mutate = jest.fn();
    jest.mocked(useSignOut).mockReturnValue({ mutate, isPending: false } as never);
    useAuthStore.getState().setSignedIn(guestMe);
    jest.mocked(fetchMe).mockResolvedValue(guestMe);
    jest.mocked(fetchCurrentHome).mockResolvedValue(sampleHome);
    jest.mocked(fetchMembers).mockResolvedValue(sampleMembers);

    await renderSettings();
    const signOut = await screen.findByRole('button', { name: 'Đăng xuất' });
    expect(signOut.props.accessibilityState?.disabled).toBeFalsy();
    await fireEvent.press(signOut);

    expect(mutate).toHaveBeenCalledTimes(1);
  });

  it('signs out once, without confirmation, from the root screen', async () => {
    const mutate = jest.fn();
    jest.mocked(useSignOut).mockReturnValue({ mutate, isPending: false } as never);
    jest.mocked(fetchMe).mockResolvedValue(sampleMe);
    jest.mocked(fetchCurrentHome).mockResolvedValue(sampleHome);
    jest.mocked(fetchMembers).mockResolvedValue(sampleMembers);

    await renderSettings();
    await fireEvent.press(await screen.findByRole('button', { name: 'Đăng xuất' }));

    expect(mutate).toHaveBeenCalledTimes(1);
  });

  it('shows loading state while profile is pending', async () => {
    jest.mocked(fetchMe).mockReturnValue(new Promise(() => undefined));
    jest.mocked(fetchCurrentHome).mockReturnValue(new Promise(() => undefined));

    await renderSettings();

    expect(screen.getAllByRole('progressbar').length).toBeGreaterThan(0);
    // Rows that need no data do not wait.
    expect(screen.getByRole('button', { name: /Giao diện/ })).toBeTruthy();
  });

  it('shows error state and retries when initial load fails', async () => {
    jest.mocked(fetchMe).mockRejectedValueOnce(new ApiError(500, 'Server down', {}));
    jest.mocked(fetchCurrentHome).mockResolvedValue(sampleHome);
    jest.mocked(fetchMembers).mockResolvedValue(sampleMembers);

    await renderSettings();

    const retry = await screen.findByRole('button', { name: 'Thử lại' });
    jest.mocked(fetchMe).mockResolvedValueOnce(sampleMe);
    await fireEvent.press(retry);

    expect(await screen.findByText('Trần Đình')).toBeTruthy();
  });

  it('keeps cached data when a background refresh fails', async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    });
    client.setQueryData(profileKeys.me, sampleMe);
    client.setQueryData(householdKeys.home, sampleHome);
    client.setQueryData(householdKeys.members(sampleHome.id), sampleMembers);
    jest.mocked(fetchMe).mockRejectedValue(new ApiError(500, 'Refresh failed', {}));
    jest.mocked(fetchCurrentHome).mockResolvedValue(sampleHome);
    jest.mocked(fetchMembers).mockResolvedValue(sampleMembers);

    await renderSettings(client);

    expect(await screen.findByText('Trần Đình')).toBeTruthy();
    expect(await screen.findByText('Refresh failed')).toBeTruthy();
    expect(screen.getByText('Nhà Cầu Giấy')).toBeTruthy();
  });

  it('renders identity, home, app rows, version footer, and navigates to sub-screens', async () => {
    jest.mocked(fetchMe).mockResolvedValue(sampleMe);
    jest.mocked(fetchCurrentHome).mockResolvedValue(sampleHome);
    jest.mocked(fetchMembers).mockResolvedValue(sampleMembers);

    await renderSettings();

    expect(await screen.findByText('Trần Đình')).toBeTruthy();
    expect(screen.getByText('Tài khoản và bảo mật')).toBeTruthy();
    expect(screen.getByText('Nhà Cầu Giấy')).toBeTruthy();
    expect(await screen.findByText('3 người')).toBeTruthy();
    expect(screen.getByText('chốt số ngày 5')).toBeTruthy();
    expect(screen.getByText('WattPrint 2.0.0')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Trần Đình' }));
    expect(router.push).toHaveBeenCalledWith('/settings/account');

    await fireEvent.press(screen.getByRole('button', { name: /Nhà Cầu Giấy/ }));
    expect(router.push).toHaveBeenCalledWith('/settings/home');

    await fireEvent.press(screen.getByRole('button', { name: 'Thông báo' }));
    expect(router.push).toHaveBeenCalledWith('/settings/notifications');

    await fireEvent.press(screen.getByRole('button', { name: 'Quyền riêng tư' }));
    expect(router.push).toHaveBeenCalledWith('/settings/privacy');
  });

  it('shows guest identity as Khách, lets guest open Account, and disables notifications row', async () => {
    useAuthStore.getState().setSignedIn(guestMe);
    jest.mocked(fetchMe).mockResolvedValue(guestMe);
    jest
      .mocked(fetchCurrentHome)
      .mockResolvedValue({ ...sampleHome, isDemo: true, role: 'viewer' });
    jest.mocked(fetchMembers).mockResolvedValue(sampleMembers);

    await renderSettings();

    expect(await screen.findByText('Khách')).toBeTruthy();
    expect(await screen.findByText('Nhà Cầu Giấy')).toBeTruthy();
    expect(fetchMembers).not.toHaveBeenCalled();
    expect(screen.getByText('Đăng nhập để quản lý tài khoản')).toBeTruthy();
    expect(screen.getByText('Đăng nhập để cài đặt thông báo')).toBeTruthy();

    const accountRow = screen.getByTestId('settings-account-row');
    const notificationsRow = screen.getByTestId('settings-notifications-row');
    expect(accountRow.props.accessibilityState?.disabled).toBeFalsy();
    expect(notificationsRow.props.accessibilityState?.disabled).toBe(true);
    expect(notificationsRow.props.className).toContain('opacity-40');

    await fireEvent.press(notificationsRow);
    expect(router.push).not.toHaveBeenCalled();

    await fireEvent.press(accountRow);
    expect(router.push).toHaveBeenCalledWith('/settings/account');
  });

  it('updates theme preference from the appearance sheet and opens about sheet', async () => {
    jest.mocked(fetchMe).mockResolvedValue(sampleMe);
    jest.mocked(fetchCurrentHome).mockResolvedValue(sampleHome);
    jest.mocked(fetchMembers).mockResolvedValue(sampleMembers);

    await renderSettings();

    const appearanceRow = await screen.findByRole('button', { name: /Giao diện/ });
    await fireEvent.press(appearanceRow);

    const darkChoice = await screen.findByRole('radio', { name: 'Tối' });
    await fireEvent.press(darkChoice);
    expect(usePreferencesStore.getState().theme).toBe('dark');

    await fireEvent.press(screen.getByRole('button', { name: 'Giới thiệu' }));
    expect(await screen.findByText('Phiên bản 2.0.0')).toBeTruthy();
  });
});
