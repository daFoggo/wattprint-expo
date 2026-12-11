import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { changePassword, sendStepUp, verifyStepUp } from '@/features/profile/api';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { useSnackbarStore } from '@/stores/snackbar-store';

import { PasswordSheet } from './password-sheet';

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
        <PasswordSheet isOpen hasPassword totp={false} onClose={onClose} />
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
      .mockResolvedValueOnce(undefined);

    await renderSheet(onClose);

    await fireEvent.changeText(screen.getByLabelText('Mật khẩu mới'), 'StrongPass!1234');
    await fireEvent.changeText(screen.getByLabelText('Nhập lại mật khẩu'), 'StrongPass!1234');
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
});
