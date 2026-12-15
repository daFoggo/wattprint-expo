import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { useForgotPassword } from '@/features/auth/hooks/use-forgot-password';

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

jest.mock('@/lib/auth/session', () => {
  const { createApiClient } = jest.requireActual<typeof import('@/lib/http')>('@/lib/http');
  return {
    apiClient: createApiClient({
      baseUrl: 'http://api.test/api/v1',
      getAccessToken: () => 'secret-tok',
    }),
  };
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { mutations: { retry: false, gcTime: Infinity } } })}
  >
    {children}
  </QueryClientProvider>
);

beforeEach(() => mockFetch.mockReset());

describe('useForgotPassword', () => {
  it('sends without a token', async () => {
    mockFetch.mockResolvedValueOnce({
      status: 202,
      ok: true,
      text: () => Promise.resolve(''),
      headers: new Headers(),
    });
    const { result } = await renderHook(() => useForgotPassword(), { wrapper });

    await act(() => result.current.mutateAsync('an@example.com'));

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://api.test/api/v1/users/password-reset');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({ email: 'an@example.com' });
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });
});
