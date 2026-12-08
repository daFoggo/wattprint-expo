import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as WebBrowser from 'expo-web-browser';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { useAccountAction } from '@/features/auth/hooks/use-account-action';
import { useSignOut } from '@/features/auth/hooks/use-sign-out';
import { deleteMe, fetchMe } from '@/features/profile/api';
import type { Me } from '@/features/profile/schemas';
import { i18n } from '@/i18n';
import { ApiError, NetworkError } from '@/lib/errors';
import { signOutAndClear } from '@/lib/session';
import { useAuthStore } from '@/stores/auth-store';
import { usePreferencesStore } from '@/stores/preferences-store';
import { useSnackbarStore } from '@/stores/snackbar-store';

import AccountScreen from './account';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
}));

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(),
}));

jest.mock('@/features/profile/api', () => ({
  fetchMe: jest.fn(),
  deleteMe: jest.fn(),
}));

jest.mock('@/lib/session', () => ({
  signOutAndClear: jest.fn(),
  primeAccessToken: jest.fn(),
  apiClient: { request: jest.fn() },
}));

jest.mock('@/features/auth/hooks/use-account-action', () => ({
  useAccountAction: jest.fn(),
}));

jest.mock('@/features/auth/hooks/use-sign-out', () => ({
  useSignOut: jest.fn(),
}));

const sampleMe: Me = {
  id: 'u1',
  email: 'dinh@example.com',
  full_name: 'Trần Đình',
  is_active: true,
  roles: ['user'],
};

const runAccountActionMock = jest.fn();
const signOutMutateMock = jest.fn();

function renderAccount() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  return render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <AccountScreen />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  onlineManager.setOnline(true);
  useAuthStore.getState().setSignedIn(sampleMe);
  usePreferencesStore.getState().setLanguage('vi');
  useSnackbarStore.getState().hide();
  await i18n.changeLanguage('vi');

  jest.mocked(fetchMe).mockResolvedValue(sampleMe);
  jest.mocked(signOutAndClear).mockResolvedValue();
  jest.mocked(WebBrowser.openBrowserAsync).mockResolvedValue({ type: 'opened' } as never);
  jest.mocked(useAccountAction).mockReturnValue({
    mutateAsync: runAccountActionMock,
    isPending: false,
  } as never);
  jest.mocked(useSignOut).mockReturnValue({
    mutate: signOutMutateMock,
    isPending: false,
  } as never);
});

describe('AccountScreen', () => {
  it('shows loading state while profile is pending', async () => {
    jest.mocked(fetchMe).mockReturnValue(new Promise(() => undefined));

    await renderAccount();

    expect(screen.getByRole('progressbar')).toBeTruthy();
  });

  it('shows error state and retries when profile load fails', async () => {
    jest.mocked(fetchMe).mockRejectedValueOnce(new ApiError(500, 'Load failed', {}));

    await renderAccount();

    const retry = await screen.findByRole('button', { name: 'Thử lại' });
    jest.mocked(fetchMe).mockResolvedValueOnce(sampleMe);
    await fireEvent.press(retry);

    expect(await screen.findByText('dinh@example.com')).toBeTruthy();
  });

  it('renders identity card and launches Keycloak actions for name, password, 2FA, and sessions', async () => {
    runAccountActionMock.mockResolvedValue('success');

    await renderAccount();

    expect(await screen.findByText('dinh@example.com')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: /Sửa tên/ }));
    expect(runAccountActionMock).toHaveBeenCalledWith('UPDATE_PROFILE');
    await waitFor(() => expect(useSnackbarStore.getState().message).toBe('Đã cập nhật tài khoản'));

    await fireEvent.press(screen.getByRole('button', { name: 'Mật khẩu' }));
    expect(runAccountActionMock).toHaveBeenCalledWith('UPDATE_PASSWORD');

    await fireEvent.press(screen.getByRole('button', { name: 'Xác thực 2 bước' }));
    expect(runAccountActionMock).toHaveBeenCalledWith('CONFIGURE_TOTP');

    await fireEvent.press(screen.getByRole('button', { name: 'Phiên đăng nhập' }));
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledTimes(1);
  });

  it('changes language in the preferences store via the language sheet', async () => {
    await renderAccount();

    await fireEvent.press(await screen.findByRole('button', { name: /Ngôn ngữ/ }));
    await fireEvent.press(await screen.findByRole('radio', { name: 'English' }));

    expect(usePreferencesStore.getState().language).toBe('en');
  });

  it('calls sign-out hook once without confirmation', async () => {
    await renderAccount();

    await fireEvent.press(await screen.findByRole('button', { name: 'Đăng xuất' }));

    expect(signOutMutateMock).toHaveBeenCalledTimes(1);
  });

  it('keeps the session and shows an inline offline message when deleting account while offline', async () => {
    jest.mocked(deleteMe).mockRejectedValue(new NetworkError('offline'));

    await renderAccount();

    const deleteRow = await screen.findByRole('button', { name: 'Xoá tài khoản' });
    onlineManager.setOnline(false);
    await fireEvent.press(deleteRow);
    const confirmButtons = await screen.findAllByRole('button', { name: 'Xoá tài khoản' });
    await fireEvent.press(confirmButtons[confirmButtons.length - 1]);

    expect(
      await screen.findByText('Không có kết nối. Hãy kết nối mạng để xoá tài khoản.'),
    ).toBeTruthy();
    expect(signOutAndClear).not.toHaveBeenCalled();
    expect(useAuthStore.getState().status).toBe('signedIn');
  });

  it('shows a mapped Snackbar message when delete fails with a backend refusal', async () => {
    jest
      .mocked(deleteMe)
      .mockRejectedValue(
        new ApiError(409, 'refused', { detail: 'refused', code: 'home_has_members' }),
      );

    await renderAccount();

    await fireEvent.press(await screen.findByRole('button', { name: 'Xoá tài khoản' }));
    const confirmButtons = await screen.findAllByRole('button', { name: 'Xoá tài khoản' });
    await fireEvent.press(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() =>
      expect(useSnackbarStore.getState().message).toBe(
        'Hãy xoá các thành viên khác hoặc rời nhà trước khi xoá tài khoản.',
      ),
    );
    expect(signOutAndClear).not.toHaveBeenCalled();
  });

  it('disables confirm button while delete is in flight and signs out on success', async () => {
    let resolveDelete: (() => void) | undefined;
    jest.mocked(deleteMe).mockImplementation(
      () =>
        new Promise<undefined>((resolve) => {
          resolveDelete = () => resolve(undefined);
        }),
    );

    await renderAccount();

    await fireEvent.press(await screen.findByRole('button', { name: 'Xoá tài khoản' }));
    const confirmButtons = await screen.findAllByRole('button', { name: 'Xoá tài khoản' });
    const confirmButton = confirmButtons[confirmButtons.length - 1];
    await fireEvent.press(confirmButton);

    await waitFor(() => {
      const updated = screen.getAllByRole('button', { name: 'Xoá tài khoản' });
      expect(updated[updated.length - 1].props.accessibilityState?.disabled).toBe(true);
    });

    resolveDelete?.();
    await waitFor(() => expect(signOutAndClear).toHaveBeenCalledTimes(1));
  });

  it('shows a one-line Khách card, disables account-changing rows, and keeps sign-out and language enabled for guests', async () => {
    const guestMe: Me = {
      id: 'g1',
      email: 'demo-1@guest.wattprint.local',
      full_name: 'Guest',
      is_active: true,
      roles: ['user'],
    };
    useAuthStore.getState().setSignedIn(guestMe);
    jest.mocked(fetchMe).mockResolvedValue(guestMe);

    await renderAccount();

    expect(await screen.findByText('Khách')).toBeTruthy();
    expect(screen.queryByText(guestMe.email)).toBeNull();
    expect(screen.getByText('Đăng nhập để quản lý tài khoản')).toBeTruthy();

    for (const label of [
      'Sửa tên',
      'Mật khẩu',
      'Xác thực 2 bước',
      'Phiên đăng nhập',
      'Xoá tài khoản',
    ]) {
      const row = screen.getByRole('button', { name: label });
      expect(row.props.accessibilityState?.disabled).toBe(true);
      expect(row.props.className).toContain('opacity-40');
    }

    const languageRow = screen.getByRole('button', { name: /Ngôn ngữ/ });
    expect(languageRow.props.accessibilityState?.disabled).toBeFalsy();

    const signOutBtn = screen.getByRole('button', { name: 'Đăng xuất' });
    expect(signOutBtn.props.className.split(/\s+/)).toContain('min-h-12');
    expect(signOutBtn.props.accessibilityState?.disabled).toBeFalsy();
    await fireEvent.press(signOutBtn);
    expect(signOutMutateMock).toHaveBeenCalledTimes(1);
  });
});
