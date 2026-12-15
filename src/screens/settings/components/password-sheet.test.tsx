import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { changePassword, sendStepUp, verifyStepUp } from '@/features/profile/api';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { useSnackbarStore } from '@/stores/snackbar-store';

import { PasswordSheet } from '@/features/profile/components/password-sheet';

import { AccountStepUpSheet } from './account-step-up-sheet';

jest.mock('@/lib/auth/session', () => ({ signOutAndClear: jest.fn() }));
jest.mock('@/features/profile/api', () => ({
  changePassword: jest.fn(),
  sendStepUp: jest.fn(),
  verifyStepUp: jest.fn(),
}));

jest.mock('@/features/auth/hooks/use-reauthenticate', () => ({
  useReauthenticate: jest.fn(() => ({ mutateAsync: jest.fn(), isPending: false })),
}));

function renderSheet(onClose = jest.fn()) {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false, gcTime: Infinity } },
  });
  return render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <PasswordSheet
          open
          mode="change"
          stepUpMethod="code"
          StepUp={AccountStepUpSheet}
          onClose={onClose}
        />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
}

afterEach(() => useSnackbarStore.getState().hide());

beforeEach(async () => {
  jest.clearAllMocks();
  await i18n.changeLanguage('vi');
  jest.mocked(sendStepUp).mockResolvedValue(undefined);
  jest.mocked(verifyStepUp).mockResolvedValue({ token: 'pw-step-tok', expires_in: 300 });
});

describe('PasswordSheet', () => {
  it('opens step-up on 403 step_up_required, verifies the code, and retries with the token', async () => {
    const onClose = jest.fn();
    jest
      .mocked(changePassword)
      .mockRejectedValueOnce(
        new ApiError(403, 'Step-up required', {
          detail: 'Step-up required',
          code: 'step_up_required',
        }),
      )
      .mockResolvedValueOnce({ sessions_revoked: true });

    await renderSheet(onClose);

    await fireEvent.changeText(screen.getByLabelText('Mật khẩu mới'), 'StrongPass!1234');
    await fireEvent.press(screen.getByRole('button', { name: 'Cập nhật mật khẩu' }));

    await waitFor(() => expect(changePassword).toHaveBeenCalledWith('StrongPass!1234', undefined));

    await fireEvent.press(await screen.findByRole('button', { name: 'Gửi mã xác minh' }));
    await waitFor(() => expect(sendStepUp).toHaveBeenCalledWith('password'));

    await fireEvent.changeText(await screen.findByLabelText('Mã xác minh'), '123456');
    await fireEvent.press(screen.getByRole('button', { name: 'Xác minh' }));
    await waitFor(() => expect(verifyStepUp).toHaveBeenCalledWith('password', '123456'));

    await waitFor(() =>
      expect(changePassword).toHaveBeenNthCalledWith(2, 'StrongPass!1234', 'pw-step-tok'),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('says other sessions may still be signed in when the backend could not end them', async () => {
    const onClose = jest.fn();
    jest.mocked(changePassword).mockResolvedValueOnce({ sessions_revoked: false });

    await renderSheet(onClose);

    await fireEvent.changeText(screen.getByLabelText('Mật khẩu mới'), 'StrongPass!1234');
    await fireEvent.press(screen.getByRole('button', { name: 'Cập nhật mật khẩu' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(useSnackbarStore.getState().message).toBe(
      'Đã cập nhật mật khẩu. Máy khác có thể vẫn đăng nhập, hãy đăng xuất ở mục Phiên đăng nhập.',
    );
  });
});

test('explains a password longer than 256 characters', async () => {
  await renderSheet();
  await fireEvent.changeText(screen.getByLabelText('Mật khẩu mới'), 'a'.repeat(257));
  await fireEvent.press(screen.getByRole('button', { name: 'Cập nhật mật khẩu' }));
  expect(await screen.findByText('Mật khẩu tối đa 256 ký tự.')).toBeOnTheScreen();
  expect(changePassword).not.toHaveBeenCalled();
});

test('lets the user reveal the new password to check it, as the web field does', async () => {
  await renderSheet();
  const field = screen.getByLabelText('Mật khẩu mới');
  expect(field.props.secureTextEntry).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Hiện mật khẩu' }));
  expect(screen.getByLabelText('Mật khẩu mới').props.secureTextEntry).toBe(false);
  await fireEvent.press(screen.getByRole('button', { name: 'Ẩn mật khẩu' }));
  expect(screen.getByLabelText('Mật khẩu mới').props.secureTextEntry).toBe(true);
});
