import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { authService } from '@/lib/auth/client';
import { primeAccessToken } from '@/lib/auth/session';
import { useReauthenticate } from '@/features/auth/hooks/use-reauthenticate';

jest.mock('@/lib/auth/client', () => ({ authService: { reauthenticate: jest.fn() } }));
jest.mock('@/lib/auth/session', () => ({ primeAccessToken: jest.fn() }));

const reauthenticate = authService.reauthenticate as unknown as jest.Mock;
const client = new QueryClient({
  defaultOptions: { mutations: { retry: false, gcTime: Infinity } },
});
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

beforeEach(() => jest.clearAllMocks());

describe('useReauthenticate', () => {
  it('primes the fresh access token on success', async () => {
    reauthenticate.mockResolvedValue({ status: 'success', accessToken: 'fresh-jwt' });
    const { result } = await renderHook(() => useReauthenticate(), { wrapper });

    let status: string | undefined;
    await act(async () => {
      status = await result.current.mutateAsync();
    });

    expect(status).toBe('success');
    expect(primeAccessToken).toHaveBeenCalledWith('fresh-jwt');
  });

  it.each(['cancelled', 'error', 'mismatch'])(
    'keeps the cached token when reauthentication returns %s',
    async (outcome) => {
      reauthenticate.mockResolvedValue({ status: outcome });
      const { result } = await renderHook(() => useReauthenticate(), { wrapper });

      let status: string | undefined;
      await act(async () => {
        status = await result.current.mutateAsync();
      });

      expect(status).toBe(outcome);
      expect(primeAccessToken).not.toHaveBeenCalled();
    },
  );
});
