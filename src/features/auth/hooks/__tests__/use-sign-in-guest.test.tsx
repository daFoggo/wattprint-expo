import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { authService } from '@/lib/auth/client';
import { ApiError } from '@/lib/errors';
import { primeAccessToken } from '@/lib/auth/session';
import { useAuthStore } from '@/stores/auth-store';
import { useSignInGuest } from '@/features/auth/hooks/use-sign-in-guest';

jest.mock('@/lib/auth/client', () => ({ authService: { signInGuest: jest.fn() } }));
jest.mock('@/lib/auth/session', () => ({ primeAccessToken: jest.fn() }));

const signInGuest = authService.signInGuest as unknown as jest.Mock;
const user = {
  id: 'g',
  email: 'g@guest.wattprint.local',
  full_name: null,
  is_active: true,
  roles: [],
};
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { mutations: { retry: false, gcTime: Infinity } } })}
  >
    {children}
  </QueryClientProvider>
);

beforeEach(() => {
  jest.clearAllMocks();
  useAuthStore.setState({ status: 'signedOut', user: null });
});

describe('useSignInGuest', () => {
  it('opens the demo session for the chosen home and signs in', async () => {
    signInGuest.mockResolvedValue({ accessToken: 'ga', user });
    const { result } = await renderHook(() => useSignInGuest(), { wrapper });

    await act(() => result.current.mutateAsync('2'));

    expect(signInGuest).toHaveBeenCalledWith('2');
    expect(primeAccessToken).toHaveBeenCalledWith('ga');
    expect(useAuthStore.getState()).toMatchObject({ status: 'signedIn', user });
  });

  it('stays signed out when the demo is full or rate limited', async () => {
    signInGuest.mockRejectedValue(new ApiError(503, 'full', { code: 'demo_full' }));
    const { result } = await renderHook(() => useSignInGuest(), { wrapper });

    await act(() => result.current.mutate('2'));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(useAuthStore.getState().status).toBe('signedOut');
  });
});
