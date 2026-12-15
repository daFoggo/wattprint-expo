import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import {
  confirmEmailChange,
  requestEmailChange,
  sendStepUp,
  verifyStepUp,
} from '@/features/profile/api';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { useSnackbarStore } from '@/stores/snackbar-store';

import { EmailSheet } from '@/features/profile/components/email-sheet';

import { AccountStepUpSheet } from './account-step-up-sheet';

jest.mock('@/lib/auth/session', () => ({ signOutAndClear: jest.fn() }));
jest.mock('@/features/profile/api', () => ({
  requestEmailChange: jest.fn(),
  confirmEmailChange: jest.fn(),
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
        <EmailSheet
          open
          currentEmail="old@example.com"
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
  jest.mocked(verifyStepUp).mockResolvedValue({ token: 'email-step-tok', expires_in: 300 });
  jest.mocked(confirmEmailChange).mockResolvedValue({
    id: '11111111-1111-4111-8111-111111111111',
    email: 'new@example.com',
    full_name: 'An',
    is_active: true,
    sessions_revoked: true,
  });
});

describe('EmailSheet', () => {
  it('opens step-up on 403 step_up_required, verifies the code, and retries with the token', async () => {
    jest
      .mocked(requestEmailChange)
      .mockRejectedValueOnce(
        new ApiError(403, 'Step-up required', {
          detail: 'Step-up required',
          code: 'step_up_required',
        }),
      )
      .mockResolvedValueOnce(undefined);

    await renderSheet();

    await fireEvent.changeText(screen.getByLabelText('Email mới'), 'new@example.com');
    await fireEvent.press(screen.getByRole('button', { name: 'Gửi mã' }));

    await waitFor(() =>
      expect(requestEmailChange).toHaveBeenCalledWith('new@example.com', undefined),
    );

    await fireEvent.press(await screen.findByRole('button', { name: 'Gửi mã xác minh' }));
    await waitFor(() => expect(sendStepUp).toHaveBeenCalledWith('email'));

    await fireEvent.changeText(await screen.findByLabelText('Mã xác minh'), '654321');
    await fireEvent.press(screen.getByRole('button', { name: 'Xác minh' }));
    await waitFor(() => expect(verifyStepUp).toHaveBeenCalledWith('email', '654321'));

    await waitFor(() =>
      expect(requestEmailChange).toHaveBeenNthCalledWith(2, 'new@example.com', 'email-step-tok'),
    );
    expect(await screen.findByText('Xác nhận email mới')).toBeTruthy();
  });
});

test('resends to the pending address and retries after another step-up', async () => {
  jest
    .mocked(requestEmailChange)
    .mockResolvedValueOnce(undefined)
    .mockRejectedValueOnce(new ApiError(403, 'Step-up required', { code: 'step_up_required' }))
    .mockResolvedValueOnce(undefined);

  await renderSheet();
  await fireEvent.changeText(screen.getByLabelText('Email mới'), 'new@example.com');
  await fireEvent.press(screen.getByRole('button', { name: 'Gửi mã' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Gửi lại mã' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Gửi mã xác minh' }));
  await fireEvent.changeText(await screen.findByLabelText('Mã xác minh'), '654321');
  await fireEvent.press(screen.getByRole('button', { name: 'Xác minh' }));
  await waitFor(() => {
    expect(requestEmailChange).toHaveBeenNthCalledWith(2, 'new@example.com', undefined);
    expect(requestEmailChange).toHaveBeenNthCalledWith(3, 'new@example.com', 'email-step-tok');
  });
});

test('confirms a resent code so the user does not tap again into a rate limit', async () => {
  jest.mocked(requestEmailChange).mockResolvedValue(undefined);
  useSnackbarStore.getState().hide();
  await renderSheet();
  await fireEvent.changeText(screen.getByLabelText('Email mới'), 'new@example.com');
  await fireEvent.press(screen.getByRole('button', { name: 'Gửi mã' }));
  expect(useSnackbarStore.getState().message).toBeNull();
  await fireEvent.press(await screen.findByRole('button', { name: 'Gửi lại mã' }));
  await waitFor(() =>
    expect(useSnackbarStore.getState().message).toBe('Đã gửi mã mới đến new@example.com.'),
  );
});
