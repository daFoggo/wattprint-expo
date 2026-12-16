import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import {
  changePassword,
  confirmEmailChange,
  disableTotp,
  endOtherSessions,
  endSession,
  renameMe,
  requestEmailChange,
  sendStepUp,
  unlinkGoogle,
  verifyStepUp,
} from '@/features/profile/api';
import { profileKeys } from '@/features/profile/queries';
import {
  useChangePassword,
  useConfirmEmailChange,
  useDisableTotp,
  useEndOtherSessions,
  useEndSession,
  useRename,
  useRequestEmailChange,
  useSendStepUp,
  useUnlinkGoogle,
  useVerifyStepUp,
} from '@/features/profile/hooks/use-account-mutations';

jest.mock('@/lib/auth/session', () => ({ signOutAndClear: jest.fn() }));
jest.mock('@/features/profile/api', () => ({
  changePassword: jest.fn(),
  confirmEmailChange: jest.fn(),
  disableTotp: jest.fn(),
  endOtherSessions: jest.fn(),
  endSession: jest.fn(),
  renameMe: jest.fn(),
  requestEmailChange: jest.fn(),
  sendStepUp: jest.fn(),
  unlinkGoogle: jest.fn(),
  verifyStepUp: jest.fn(),
}));

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false, gcTime: Infinity } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

beforeEach(() => jest.clearAllMocks());

describe('account mutations', () => {
  it('rename invalidates me and account', async () => {
    jest.mocked(renameMe).mockResolvedValue({
      id: '11111111-1111-4111-8111-111111111111',
      email: 'an@example.com',
      fullName: 'Trần An',
      isActive: true,
    });
    const { client, wrapper } = makeWrapper();
    const invalidate = jest.spyOn(client, 'invalidateQueries');
    const { result } = await renderHook(() => useRename(), { wrapper });

    await act(() => result.current.mutateAsync('Trần An'));

    expect(renameMe).toHaveBeenCalledWith('Trần An');
    expect(invalidate).toHaveBeenCalledWith({ queryKey: profileKeys.me });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: profileKeys.account });
  });

  it('ending a session invalidates sessions', async () => {
    jest.mocked(endSession).mockResolvedValue(undefined);
    const { client, wrapper } = makeWrapper();
    const invalidate = jest.spyOn(client, 'invalidateQueries');
    const { result } = await renderHook(() => useEndSession(), { wrapper });

    await act(() => result.current.mutateAsync('sess-2'));

    expect(endSession).toHaveBeenCalledWith('sess-2');
    expect(invalidate).toHaveBeenCalledWith({ queryKey: profileKeys.sessions });
  });

  it('ending other sessions invalidates sessions', async () => {
    jest.mocked(endOtherSessions).mockResolvedValue(undefined);
    const { client, wrapper } = makeWrapper();
    const invalidate = jest.spyOn(client, 'invalidateQueries');
    const { result } = await renderHook(() => useEndOtherSessions(), { wrapper });

    await act(() => result.current.mutateAsync());

    expect(endOtherSessions).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: profileKeys.sessions });
  });

  it('verifyStepUp returns the token string', async () => {
    jest.mocked(verifyStepUp).mockResolvedValue({ token: 'step-tok', expiresIn: 300 });
    const { wrapper } = makeWrapper();
    const { result } = await renderHook(() => useVerifyStepUp(), { wrapper });

    let token: string | undefined;
    await act(async () => {
      token = await result.current.mutateAsync({ purpose: 'password', code: '123456' });
    });

    expect(verifyStepUp).toHaveBeenCalledWith('password', '123456');
    expect(token).toBe('step-tok');
  });

  it('sends step-up, changes password, changes email, unlinks Google and disables TOTP with proper invalidations', async () => {
    jest.mocked(sendStepUp).mockResolvedValue(undefined);
    jest.mocked(changePassword).mockResolvedValue({ sessionsRevoked: true });
    jest.mocked(requestEmailChange).mockResolvedValue(undefined);
    jest.mocked(confirmEmailChange).mockResolvedValue({
      id: '11111111-1111-4111-8111-111111111111',
      email: 'new@example.com',
      fullName: 'Trần An',
      isActive: true,
      sessionsRevoked: true,
    });
    jest.mocked(unlinkGoogle).mockResolvedValue(undefined);
    jest.mocked(disableTotp).mockResolvedValue(undefined);

    const { client, wrapper } = makeWrapper();
    const invalidate = jest.spyOn(client, 'invalidateQueries');

    const sendHook = await renderHook(() => useSendStepUp(), { wrapper });
    await act(() => sendHook.result.current.mutateAsync('email'));
    expect(sendStepUp).toHaveBeenCalledWith('email');

    const pwHook = await renderHook(() => useChangePassword(), { wrapper });
    await act(() => pwHook.result.current.mutateAsync({ password: 'new', stepUp: 't1' }));
    expect(changePassword).toHaveBeenCalledWith('new', 't1');
    expect(invalidate).toHaveBeenCalledWith({ queryKey: profileKeys.account });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: profileKeys.sessions });

    const reqEmailHook = await renderHook(() => useRequestEmailChange(), { wrapper });
    await act(() =>
      reqEmailHook.result.current.mutateAsync({ email: 'new@example.com', stepUp: 't2' }),
    );
    expect(requestEmailChange).toHaveBeenCalledWith('new@example.com', 't2');

    invalidate.mockClear();
    const confirmEmailHook = await renderHook(() => useConfirmEmailChange(), { wrapper });
    await act(() => confirmEmailHook.result.current.mutateAsync('654321'));
    expect(confirmEmailChange).toHaveBeenCalledWith('654321');
    expect(invalidate).toHaveBeenCalledWith({ queryKey: profileKeys.me });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: profileKeys.account });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: profileKeys.sessions });

    invalidate.mockClear();
    const googleHook = await renderHook(() => useUnlinkGoogle(), { wrapper });
    await act(() => googleHook.result.current.mutateAsync('t3'));
    expect(unlinkGoogle).toHaveBeenCalledWith('t3');
    expect(invalidate).toHaveBeenCalledWith({ queryKey: profileKeys.account });

    invalidate.mockClear();
    const totpHook = await renderHook(() => useDisableTotp(), { wrapper });
    await act(() => totpHook.result.current.mutateAsync('t4'));
    expect(disableTotp).toHaveBeenCalledWith('t4');
    expect(invalidate).toHaveBeenCalledWith({ queryKey: profileKeys.account });
  });
});
