import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { useAccountAction } from '@/features/auth/hooks/use-account-action';
import { useReauthenticate } from '@/features/auth/hooks/use-reauthenticate';
import {
  changePassword,
  confirmEmailChange,
  deleteMe,
  disableTotp,
  fetchAccount,
  fetchMe,
  renameMe,
  requestEmailChange,
  sendStepUp,
  unlinkGoogle,
  verifyStepUp,
} from '@/features/profile/api';
import type { Account, Me } from '@/features/profile/schemas';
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
  fetchAccount: jest.fn(),
  renameMe: jest.fn(),
  changePassword: jest.fn(),
  requestEmailChange: jest.fn(),
  confirmEmailChange: jest.fn(),
  sendStepUp: jest.fn(),
  verifyStepUp: jest.fn(),
  unlinkGoogle: jest.fn(),
  disableTotp: jest.fn(),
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

jest.mock('@/features/auth/hooks/use-reauthenticate', () => ({
  useReauthenticate: jest.fn(),
}));

const sampleMe: Me = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'dinh@example.com',
  full_name: 'Trần Đình',
  is_active: true,
  roles: ['user'],
};

const sampleAccount: Account = {
  email: 'dinh@example.com',
  email_verified: true,
  full_name: 'Trần Đình',
  has_password: true,
  totp_enabled: false,
  google_linked: true,
};

const runAccountActionMock = jest.fn();
const reauthenticateMock = jest.fn();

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

afterEach(() => useSnackbarStore.getState().hide());

beforeEach(async () => {
  jest.clearAllMocks();
  onlineManager.setOnline(true);
  useAuthStore.getState().setSignedIn(sampleMe);
  usePreferencesStore.getState().setLanguage('vi');
  useSnackbarStore.getState().hide();
  await i18n.changeLanguage('vi');

  jest.mocked(fetchMe).mockResolvedValue(sampleMe);
  jest.mocked(fetchAccount).mockResolvedValue(sampleAccount);
  jest.mocked(signOutAndClear).mockResolvedValue();
  jest.mocked(sendStepUp).mockResolvedValue(undefined);
  jest.mocked(verifyStepUp).mockResolvedValue({ token: 'step-tok', expires_in: 300 });
  jest.mocked(renameMe).mockResolvedValue({
    id: sampleMe.id,
    email: sampleMe.email,
    full_name: 'Trần Văn An',
    is_active: true,
  });
  jest.mocked(changePassword).mockResolvedValue(undefined);
  jest.mocked(requestEmailChange).mockResolvedValue(undefined);
  jest.mocked(confirmEmailChange).mockResolvedValue({
    id: sampleMe.id,
    email: 'new@example.com',
    full_name: sampleMe.full_name,
    is_active: true,
  });
  jest.mocked(unlinkGoogle).mockResolvedValue(undefined);
  jest.mocked(disableTotp).mockResolvedValue(undefined);
  jest.mocked(deleteMe).mockResolvedValue(undefined);
  jest.mocked(WebBrowser.openBrowserAsync).mockResolvedValue({ type: 'opened' } as never);
  jest.mocked(useAccountAction).mockReturnValue({
    mutateAsync: runAccountActionMock,
    isPending: false,
  } as never);
  jest.mocked(useReauthenticate).mockReturnValue({
    mutateAsync: reauthenticateMock,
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

    expect((await screen.findAllByText('dinh@example.com')).length).toBeGreaterThan(0);
  });

  it('no row opens the account console and sessions navigates natively', async () => {
    runAccountActionMock.mockResolvedValue('success');
    await renderAccount();

    expect((await screen.findAllByText('dinh@example.com')).length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByRole('button', { name: 'Phiên đăng nhập' }));
    expect(router.push).toHaveBeenCalledWith('/settings/sessions');
    expect(WebBrowser.openBrowserAsync).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: /Xác thực 2 bước/ }));
    expect(runAccountActionMock).toHaveBeenCalledWith('CONFIGURE_TOTP');
    expect(WebBrowser.openBrowserAsync).not.toHaveBeenCalled();
  });

  it('Google unlink is disabled without a password', async () => {
    jest.mocked(fetchAccount).mockResolvedValue({
      ...sampleAccount,
      has_password: false,
      google_linked: true,
    });

    await renderAccount();

    const googleRow = await screen.findByRole('button', { name: /Google/ });
    expect(googleRow.props.accessibilityState?.disabled).toBe(true);
    expect(screen.getByText('Đặt mật khẩu trước khi huỷ liên kết Google')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Đặt mật khẩu' })).toBeTruthy();
  });

  it('delete asks for step-up before the confirm dialog', async () => {
    await renderAccount();

    await fireEvent.press(await screen.findByRole('button', { name: 'Xoá tài khoản' }));

    // Step-up sheet opens first; confirm dialog is not shown yet.
    expect(await screen.findByText('Xác minh danh tính')).toBeTruthy();
    expect(
      screen.queryByText(
        'Tài khoản và dữ liệu của bạn sẽ bị xoá vĩnh viễn. Nếu nhà chỉ có một mình bạn, nhà và toàn bộ số đo cũng sẽ bị xoá.',
      ),
    ).toBeNull();

    // Complete email code step-up.
    await fireEvent.press(screen.getByRole('button', { name: 'Gửi mã xác minh' }));
    await waitFor(() => expect(sendStepUp).toHaveBeenCalledWith('delete'));

    await fireEvent.changeText(await screen.findByLabelText('Mã xác minh'), '123456');
    await fireEvent.press(screen.getByRole('button', { name: 'Xác minh' }));
    await waitFor(() => expect(verifyStepUp).toHaveBeenCalledWith('delete', '123456'));

    // Now the confirm dialog opens and forwards the step-up token to deleteMe.
    expect(
      await screen.findByText(
        'Tài khoản và dữ liệu của bạn sẽ bị xoá vĩnh viễn. Nếu nhà chỉ có một mình bạn, nhà và toàn bộ số đo cũng sẽ bị xoá.',
      ),
    ).toBeTruthy();
    const confirmButtons = screen.getAllByRole('button', { name: 'Xoá tài khoản' });
    await fireEvent.press(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => expect(deleteMe).toHaveBeenCalledWith('step-tok'));
    await waitFor(() => expect(signOutAndClear).toHaveBeenCalledTimes(1));
  });

  it('a TOTP user sees the browser check, not a code', async () => {
    jest.mocked(fetchAccount).mockResolvedValue({
      ...sampleAccount,
      totp_enabled: true,
    });
    reauthenticateMock.mockResolvedValue('success');

    await renderAccount();

    await fireEvent.press(await screen.findByRole('button', { name: 'Xoá tài khoản' }));

    expect(await screen.findByRole('button', { name: 'Xác minh lại' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Gửi mã xác minh' })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Xác minh lại' }));
    await waitFor(() => expect(reauthenticateMock).toHaveBeenCalledTimes(1));
    expect(
      await screen.findByText(
        'Tài khoản và dữ liệu của bạn sẽ bị xoá vĩnh viễn. Nếu nhà chỉ có một mình bạn, nhà và toàn bộ số đo cũng sẽ bị xoá.',
      ),
    ).toBeTruthy();
  });

  it('keeps the session and shows an inline offline message when deleting account while offline', async () => {
    jest.mocked(deleteMe).mockRejectedValue(new NetworkError('offline'));

    await renderAccount();

    const deleteRow = await screen.findByRole('button', { name: 'Xoá tài khoản' });
    onlineManager.setOnline(false);
    await fireEvent.press(deleteRow);

    expect(
      await screen.findByText('Không có kết nối. Hãy kết nối mạng để xoá tài khoản.'),
    ).toBeTruthy();
    expect(signOutAndClear).not.toHaveBeenCalled();
    expect(useAuthStore.getState().status).toBe('signedIn');
  });

  it('changes language in the preferences store via the language sheet', async () => {
    await renderAccount();

    await fireEvent.press(await screen.findByRole('button', { name: /Ngôn ngữ/ }));
    await fireEvent.press(await screen.findByRole('radio', { name: 'English' }));

    expect(usePreferencesStore.getState().language).toBe('en');
  });

  it('shows a one-line Khách card, disables account-changing rows, and keeps language enabled for guests', async () => {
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
    expect(fetchAccount).not.toHaveBeenCalled();

    for (const label of [
      'Tên',
      'Email',
      'Mật khẩu',
      'Xác thực 2 bước',
      'Google',
      'Phiên đăng nhập',
      'Xoá tài khoản',
    ]) {
      const row = screen.getByRole('button', { name: label });
      expect(row.props.accessibilityState?.disabled).toBe(true);
      expect(row.props.className).toContain('opacity-40');
    }

    const languageRow = screen.getByRole('button', { name: /Ngôn ngữ/ });
    expect(languageRow.props.accessibilityState?.disabled).toBeFalsy();
  });
});
