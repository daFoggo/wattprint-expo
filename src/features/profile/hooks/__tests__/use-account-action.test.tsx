import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { authService } from '@/lib/auth/client';
import { primeAccessToken } from '@/lib/auth/session';
import { useAccountAction } from '@/features/profile/hooks/use-account-action';

jest.mock('@/lib/auth/client', () => ({ authService: { runAction: jest.fn() } }));
jest.mock('@/lib/auth/session', () => ({ primeAccessToken: jest.fn() }));

const runAction = authService.runAction as unknown as jest.Mock;
const client = new QueryClient({
  defaultOptions: { mutations: { retry: false, gcTime: Infinity } },
});
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

beforeEach(() => jest.clearAllMocks());

describe('useAccountAction', () => {
  it('primes the new token and reloads the profile on success', async () => {
    runAction.mockResolvedValue({ status: 'success', accessToken: 'a2' });
    const invalidate = jest.spyOn(client, 'invalidateQueries');
    const { result } = await renderHook(() => useAccountAction(), { wrapper });

    await act(() => result.current.mutateAsync('idp_link:google'));

    expect(runAction).toHaveBeenCalledWith('idp_link:google');
    expect(primeAccessToken).toHaveBeenCalledWith('a2');
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['profile', 'me'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['profile', 'account'] });
  });

  it.each(['cancelled', 'error', 'mismatch'])(
    'keeps the session and the cached token when the result is %s',
    async (status) => {
      runAction.mockResolvedValue({ status });
      const { result } = await renderHook(() => useAccountAction(), { wrapper });

      await act(() => result.current.mutateAsync('CONFIGURE_TOTP'));

      expect(primeAccessToken).not.toHaveBeenCalled();
    },
  );
});
