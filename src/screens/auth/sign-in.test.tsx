import { OverlayProvider } from '@gluestack-ui/core/overlay/creator';
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';

import { useSignIn } from '@/features/auth/hooks/use-sign-in';
import { useSignInGuest } from '@/features/auth/hooks/use-sign-in-guest';
import { fetchDemoHomes } from '@/features/household/api';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { usePreferencesStore } from '@/stores/preferences-store';

import { SignInScreen } from './sign-in-screen';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/features/auth/hooks/use-sign-in', () => ({ useSignIn: jest.fn() }));
jest.mock('@/features/auth/hooks/use-sign-in-guest', () => ({ useSignInGuest: jest.fn() }));
jest.mock('@/features/household/api', () => ({ fetchDemoHomes: jest.fn() }));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn().mockResolvedValue({}) }));

const mockUseSignIn = useSignIn as jest.Mock;
const mockUseSignInGuest = useSignInGuest as jest.Mock;
const mockFetchDemoHomes = fetchDemoHomes as jest.Mock;

function makeMutation(overrides: Record<string, unknown> = {}) {
  return {
    mutate: jest.fn(),
    mutateAsync: jest.fn(),
    isPending: false,
    isError: false,
    error: null,
    variables: undefined,
    reset: jest.fn(),
    ...overrides,
  };
}

function renderScreen(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  return render(
    <OverlayProvider>
      <QueryClientProvider client={client}>{ui}</QueryClientProvider>
    </OverlayProvider>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  onlineManager.setOnline(true);
  await i18n.changeLanguage('vi');
  mockUseSignIn.mockReturnValue(makeMutation());
  mockUseSignInGuest.mockReturnValue(makeMutation());
  mockFetchDemoHomes.mockResolvedValue([]);
});

describe('SignInScreen', () => {
  it('renders heading, Google button, email field, continue button and demo link', async () => {
    await renderScreen(<SignInScreen />);

    expect(
      screen.getByRole('header', { name: 'Làm chủ năng lượng nhà bạn cùng Wappi' }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tiếp tục với Google' })).toBeTruthy();
    expect(screen.getByLabelText('Email')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tiếp tục' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Xem thử nhà mẫu' })).toBeTruthy();
  });

  it('blocks an invalid email with an inline error and makes no sign-in call', async () => {
    const signIn = makeMutation();
    mockUseSignIn.mockReturnValue(signIn);

    await renderScreen(<SignInScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email'), 'not-an-email');
    await fireEvent.press(screen.getByRole('button', { name: 'Tiếp tục' }));

    expect(await screen.findByText('Nhập địa chỉ email hợp lệ.')).toBeTruthy();
    expect(signIn.mutate).not.toHaveBeenCalled();
  });

  it('blocks an email longer than 320 characters to match forgot-password validation', async () => {
    const signIn = makeMutation();
    mockUseSignIn.mockReturnValue(signIn);

    await renderScreen(<SignInScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email'), `${'a'.repeat(310)}@example.com`);
    await fireEvent.press(screen.getByRole('button', { name: 'Tiếp tục' }));

    expect(await screen.findByText('Nhập địa chỉ email hợp lệ.')).toBeTruthy();
    expect(signIn.mutate).not.toHaveBeenCalled();
  });

  it('submits a valid trimmed email with loginHint', async () => {
    const signIn = makeMutation();
    mockUseSignIn.mockReturnValue(signIn);

    await renderScreen(<SignInScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email'), '  an@example.com  ');
    await fireEvent.press(screen.getByRole('button', { name: 'Tiếp tục' }));

    expect(signIn.mutate).toHaveBeenCalledWith({ loginHint: 'an@example.com' });
  });

  it('starts Google sign-in on Google button press', async () => {
    const signIn = makeMutation();
    mockUseSignIn.mockReturnValue(signIn);

    await renderScreen(<SignInScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Tiếp tục với Google' }));

    expect(signIn.mutate).toHaveBeenCalledWith('google');
  });

  it('disables all actions and shows a spinner on the pending button', async () => {
    mockUseSignIn.mockReturnValue(makeMutation({ isPending: true, variables: 'google' }));

    await renderScreen(<SignInScreen />);

    expect(
      screen.getByTestId('sign-in-google-spinner', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Tiếp tục với Google' }).props.accessibilityState,
    ).toMatchObject({ busy: true, disabled: true });
    expect(screen.getByRole('button', { name: 'Tiếp tục' }).props.accessibilityState).toMatchObject(
      { disabled: true },
    );
    expect(
      screen.getByRole('button', { name: 'Xem thử nhà mẫu' }).props.accessibilityState,
    ).toMatchObject({ disabled: true });
  });

  it('shows an error Banner when sign-in fails', async () => {
    mockUseSignIn.mockReturnValue(
      makeMutation({
        isError: true,
        error: new ApiError(409, 'Email taken', { code: 'account_deleting' }),
      }),
    );

    await renderScreen(<SignInScreen />);

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Tài khoản đang được xóa. Việc này xong sau ít phút.')).toBeTruthy();
  });

  it('shows no error banner when the sign-in browser is cancelled', async () => {
    mockUseSignIn.mockReturnValue(makeMutation({ isError: false, error: null, data: null }));

    await renderScreen(<SignInScreen />);

    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows an offline banner and disables actions when offline', async () => {
    onlineManager.setOnline(false);

    await renderScreen(<SignInScreen />);

    expect(screen.getByTestId('sign-in-offline')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Tiếp tục với Google' }).props.accessibilityState,
    ).toMatchObject({ disabled: true });
    expect(screen.getByRole('button', { name: 'Tiếp tục' }).props.accessibilityState).toMatchObject(
      { disabled: true },
    );
    expect(
      screen.getByRole('button', { name: 'Xem thử nhà mẫu' }).props.accessibilityState,
    ).toMatchObject({ disabled: true });
  });

  it('opens the demo homes sheet and signs in as a guest when a demo home is selected', async () => {
    const guest = makeMutation();
    mockUseSignInGuest.mockReturnValue(guest);
    mockFetchDemoHomes.mockResolvedValue([
      { key: 'cau-giay', house: 2, name: 'Nhà Cầu Giấy', devices: [] },
    ]);

    await renderScreen(<SignInScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Xem thử nhà mẫu' }));

    const row = await screen.findByRole('button', { name: /Nhà Cầu Giấy/ });
    await fireEvent.press(row);

    await waitFor(() => expect(guest.mutate).toHaveBeenCalledWith('cau-giay'));
  });

  it('toggles the language with one short button and persists it', async () => {
    await renderScreen(<SignInScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'English' }));
    expect(usePreferencesStore.getState().language).toBe('en');

    await fireEvent.press(screen.getByRole('button', { name: 'Tiếng Việt' }));
    expect(usePreferencesStore.getState().language).toBe('vi');
  });

  it('sign-in links to forgot password', async () => {
    await renderScreen(<SignInScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Quên mật khẩu?' }));

    expect(router.push).toHaveBeenCalledWith('/forgot-password');
  });

  it('gives the demo button and both legal links a 48 dp target', async () => {
    await renderScreen(<SignInScreen />);

    const demo = screen.getByRole('button', { name: 'Xem thử nhà mẫu' });
    expect(demo.props.className.split(/\s+/)).toContain('min-h-12');
    // visible 40 dp plus the 4 dp hitSlop above and below
    for (const name of ['Điều khoản', 'Quyền riêng tư']) {
      const link = screen.getByRole('link', { name });
      expect(link.props.className.split(/\s+/)).toContain('min-h-10');
      expect(link.props.hitSlop).toMatchObject({ top: 4, bottom: 4 });
    }
  });
});
