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
import { profileKeys } from '@/features/profile/queries';
import type { Account, Me } from '@/features/profile/schemas';
import { i18n } from '@/i18n';
import { ApiError, NetworkError } from '@/lib/errors';
import { signOutAndClear } from '@/lib/auth/session';
import { useAuthStore } from '@/stores/auth-store';
import { usePreferencesStore } from '@/stores/preferences-store';
import { useSnackbarStore } from '@/stores/snackbar-store';

import AccountScreen from './account-screen';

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

jest.mock('@/lib/auth/session', () => ({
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

function renderAccount(opts: { primeMe?: Me } = {}) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  if (opts.primeMe) client.setQueryData(profileKeys.me, opts.primeMe);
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
  jest.mocked(changePassword).mockResolvedValue({ sessions_revoked: true });
  jest.mocked(requestEmailChange).mockResolvedValue(undefined);
  jest.mocked(confirmEmailChange).mockResolvedValue({
    id: sampleMe.id,
    email: 'new@example.com',
    full_name: sampleMe.full_name,
    is_active: true,
    sessions_revoked: true,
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

const stepUpRequiredError = () =>
  new ApiError(403, 'Step-up required', {
    detail: 'Step-up required',
    code: 'step_up_required',
  });

async function completeEmailStepUp(purpose: 'delete' | 'unlink_google') {
  await fireEvent.press(await screen.findByRole('button', { name: 'Gửi mã xác minh' }));
  await waitFor(() => expect(sendStepUp).toHaveBeenCalledWith(purpose));

  await fireEvent.changeText(await screen.findByLabelText('Mã xác minh'), '123456');
  await fireEvent.press(screen.getByRole('button', { name: 'Xác minh' }));
  await waitFor(() => expect(verifyStepUp).toHaveBeenCalledWith(purpose, '123456'));
}

describe('AccountScreen', () => {
  it('shows loading state while profile is pending', async () => {
    jest.mocked(fetchMe).mockReturnValue(new Promise(() => undefined));

    await renderAccount();

    expect(screen.getAllByRole('progressbar').length).toBeGreaterThan(0);
    // Rows that need no data do not wait.
    expect(screen.getByRole('button', { name: /Ngôn ngữ/ })).toBeTruthy();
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
    await screen.findByText('Đang tắt');

    expect(screen.getAllByText('dinh@example.com').length).toBeGreaterThan(0);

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

    expect(await screen.findByText('Đặt mật khẩu trước khi huỷ liên kết Google')).toBeTruthy();
    const googleRow = screen.getByRole('button', { name: /Google/ });
    expect(googleRow.props.accessibilityState?.disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Đặt mật khẩu' })).toBeTruthy();
  });

  it('delete asks for step-up before the confirm dialog', async () => {
    await renderAccount();
    await screen.findByText('Đang tắt');

    await fireEvent.press(screen.getByRole('button', { name: 'Xoá tài khoản' }));
    await screen.findByText('Xác minh danh tính');

    expect(
      screen.queryByText(
        'Tài khoản và dữ liệu của bạn sẽ bị xoá vĩnh viễn. Nếu nhà chỉ có một mình bạn, nhà và toàn bộ số đo cũng sẽ bị xoá.',
      ),
    ).toBeNull();

    await completeEmailStepUp('delete');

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

  it('links to household settings when delete fails with home_has_members after step-up', async () => {
    jest
      .mocked(deleteMe)
      .mockRejectedValue(
        new ApiError(409, 'refused', { detail: 'refused', code: 'home_has_members' }),
      );

    await renderAccount();
    await screen.findByText('Đang tắt');

    await fireEvent.press(screen.getByRole('button', { name: 'Xoá tài khoản' }));
    await completeEmailStepUp('delete');

    const confirmButtons = await screen.findAllByRole('button', { name: 'Xoá tài khoản' });
    await fireEvent.press(confirmButtons[confirmButtons.length - 1]);

    expect(
      await screen.findByText('Hãy xoá các thành viên khác hoặc rời nhà trước khi xoá tài khoản.'),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Quản lý thành viên trong nhà' }));
    expect(router.push).toHaveBeenCalledWith('/settings/home');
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
    await screen.findByText('Đang tắt');

    await fireEvent.press(screen.getByRole('button', { name: 'Xoá tài khoản' }));
    await completeEmailStepUp('delete');

    const confirmButtons = await screen.findAllByRole('button', { name: 'Xoá tài khoản' });
    await fireEvent.press(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => {
      const updated = screen.getAllByRole('button', { name: 'Xoá tài khoản' });
      expect(updated[updated.length - 1].props.accessibilityState?.disabled).toBe(true);
    });

    resolveDelete?.();
    await waitFor(() => expect(signOutAndClear).toHaveBeenCalledTimes(1));
  });

  it('reopens the step-up sheet when confirm delete receives 403 step_up_required', async () => {
    jest.mocked(deleteMe).mockRejectedValueOnce(stepUpRequiredError());

    await renderAccount();
    await screen.findByText('Đang tắt');

    await fireEvent.press(screen.getByRole('button', { name: 'Xoá tài khoản' }));
    await completeEmailStepUp('delete');

    const confirmButtons = await screen.findAllByRole('button', { name: 'Xoá tài khoản' });
    await fireEvent.press(confirmButtons[confirmButtons.length - 1]);

    expect(await screen.findByText('Xác minh danh tính')).toBeTruthy();
    expect(signOutAndClear).not.toHaveBeenCalled();
  });

  it('asks confirmation before turning 2FA off, then reauthenticates on 403 step_up_required and retries', async () => {
    jest.mocked(fetchAccount).mockResolvedValue({
      ...sampleAccount,
      totp_enabled: true,
    });
    jest
      .mocked(disableTotp)
      .mockRejectedValueOnce(stepUpRequiredError())
      .mockResolvedValueOnce(undefined);
    reauthenticateMock.mockResolvedValue('success');

    await renderAccount();
    await screen.findByText('Đang bật');

    await fireEvent.press(screen.getByRole('button', { name: /Xác thực 2 bước/ }));
    expect(disableTotp).not.toHaveBeenCalled();

    await fireEvent.press(await screen.findByRole('button', { name: 'Tắt xác thực 2 bước' }));
    await waitFor(() => expect(disableTotp).toHaveBeenCalledTimes(1));

    await fireEvent.press(await screen.findByRole('button', { name: 'Xác minh lại' }));
    await waitFor(() => expect(reauthenticateMock).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(disableTotp).toHaveBeenCalledTimes(2));
  });

  it('asks confirmation before unlinking Google, verifies code on 403 step_up_required, and retries with token', async () => {
    jest
      .mocked(unlinkGoogle)
      .mockRejectedValueOnce(stepUpRequiredError())
      .mockResolvedValueOnce(undefined);

    await renderAccount();
    await screen.findByText('Đã liên kết');

    await fireEvent.press(screen.getByRole('button', { name: /Google/ }));
    expect(unlinkGoogle).not.toHaveBeenCalled();

    await fireEvent.press(await screen.findByRole('button', { name: 'Huỷ liên kết' }));
    await waitFor(() => expect(unlinkGoogle).toHaveBeenCalledWith(undefined));

    await completeEmailStepUp('unlink_google');
    await waitFor(() => expect(unlinkGoogle).toHaveBeenNthCalledWith(2, 'step-tok'));
  });

  it('renders rows from me.data with inline error when GET /users/me/account fails with 503, keeping language working', async () => {
    jest
      .mocked(fetchAccount)
      .mockRejectedValue(
        new ApiError(503, 'Account admin unavailable', { code: 'account_admin_unavailable' }),
      );

    await renderAccount();

    expect((await screen.findAllByText('Trần Đình')).length).toBeGreaterThan(0);
    expect(await screen.findByText('Account admin unavailable')).toBeTruthy();

    for (const label of ['Email', 'Mật khẩu', 'Xác thực 2 bước', 'Google', 'Xoá tài khoản']) {
      const row = screen.getByRole('button', { name: label });
      expect(row.props.accessibilityState?.disabled).toBe(true);
    }

    const languageRow = screen.getByRole('button', { name: /Ngôn ngữ/ });
    expect(languageRow.props.accessibilityState?.disabled).toBeFalsy();
    await fireEvent.press(languageRow);
    await fireEvent.press(await screen.findByRole('radio', { name: 'English' }));
    expect(usePreferencesStore.getState().language).toBe('en');
  });

  it('shows an inline OfflineState when account is paused offline while rendering me.data', async () => {
    onlineManager.setOnline(false);

    await renderAccount({ primeMe: sampleMe });

    expect(await screen.findByText('Bạn đang ngoại tuyến')).toBeTruthy();
    expect(screen.getAllByText('Trần Đình').length).toBeGreaterThan(0);
    expect(
      screen.getByRole('button', { name: 'Mật khẩu' }).props.accessibilityState?.disabled,
    ).toBe(true);
    expect(
      screen.getByRole('button', { name: /Ngôn ngữ/ }).props.accessibilityState?.disabled,
    ).toBeFalsy();
  });

  it('a TOTP user sees the browser check, not a code', async () => {
    jest.mocked(fetchAccount).mockResolvedValue({
      ...sampleAccount,
      totp_enabled: true,
    });
    reauthenticateMock.mockResolvedValue('success');

    await renderAccount();
    await screen.findByText('Đang bật');

    await fireEvent.press(screen.getByRole('button', { name: 'Xoá tài khoản' }));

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
    await screen.findByText('Đang tắt');

    const deleteRow = screen.getByRole('button', { name: 'Xoá tài khoản' });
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

  it('keeps a session warning with a route to Sessions after changing the password', async () => {
    jest.mocked(changePassword).mockResolvedValueOnce({ sessions_revoked: false });
    await renderAccount();
    const row = await screen.findByRole('button', { name: 'Mật khẩu' });
    await waitFor(() => expect(row.props.accessibilityState?.disabled).not.toBe(true));
    await fireEvent.press(row);
    await fireEvent.changeText(screen.getByLabelText('Mật khẩu mới'), 'StrongPass!1234');
    await fireEvent.press(screen.getByRole('button', { name: 'Cập nhật mật khẩu' }));
    const sessionsLink = await screen.findByRole('button', { name: 'Xem phiên đăng nhập' });
    useSnackbarStore.getState().hide();
    expect(sessionsLink).toBeOnTheScreen();
    await fireEvent.press(sessionsLink);
    expect(router.push).toHaveBeenCalledWith('/settings/sessions');
  });
});
