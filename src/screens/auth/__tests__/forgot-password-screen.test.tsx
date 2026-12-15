import { fireEvent, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { useForgotPassword } from '@/features/auth/hooks/use-forgot-password';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { makeMutation, renderWithProviders } from '@/test/render';
import { ForgotPasswordScreen } from '@/screens/auth/forgot-password-screen';

jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
}));

jest.mock('@/features/auth/hooks/use-forgot-password', () => ({
  useForgotPassword: jest.fn(),
}));

const mockUseForgotPassword = useForgotPassword as jest.Mock;

function renderScreen(ui: ReactElement) {
  return renderWithProviders(ui);
}

beforeEach(async () => {
  jest.clearAllMocks();
  await i18n.changeLanguage('vi');
  mockUseForgotPassword.mockReturnValue(makeMutation());
});

describe('ForgotPasswordScreen', () => {
  it('invalid email makes no request', async () => {
    const mutation = makeMutation();
    mockUseForgotPassword.mockReturnValue(mutation);

    await renderScreen(<ForgotPasswordScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email'), 'not-an-email');
    await fireEvent.press(screen.getByRole('button', { name: 'Gửi liên kết đặt lại' }));

    expect(await screen.findByText('Nhập địa chỉ email hợp lệ.')).toBeTruthy();
    expect(mutation.mutate).not.toHaveBeenCalled();
    expect(mutation.mutateAsync).not.toHaveBeenCalled();
  });

  it('submits a valid trimmed email and shows the sent banner on success', async () => {
    const mutation = makeMutation({ isSuccess: true });
    mockUseForgotPassword.mockReturnValue(mutation);

    await renderScreen(<ForgotPasswordScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email'), '  an@example.com  ');
    await fireEvent.press(screen.getByRole('button', { name: 'Gửi liên kết đặt lại' }));

    expect(mutation.mutate).toHaveBeenCalledWith('an@example.com');
    expect(
      screen.getByText('Nếu email này có tài khoản, chúng tôi đã gửi liên kết đặt lại mật khẩu.'),
    ).toBeTruthy();
  });

  it('shows wait text on 429 rate_limited', async () => {
    mockUseForgotPassword.mockReturnValue(
      makeMutation({
        isError: true,
        error: new ApiError(429, 'Too many requests', { code: 'rate_limited' }),
      }),
    );

    await renderScreen(<ForgotPasswordScreen />);

    expect(
      screen.getByText('Bạn gửi yêu cầu quá nhiều lần. Hãy chờ một lát rồi thử lại.'),
    ).toBeTruthy();
  });
});
