import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { ApiError } from '@/lib/errors';
import { signOutAndClear } from '@/lib/auth/session';
import { deleteMe } from '@/features/profile/api';
import { useDeleteAccount } from '@/features/profile/hooks/use-account-mutations';

jest.mock('@/features/profile/api', () => ({ deleteMe: jest.fn() }));
jest.mock('@/lib/auth/session', () => ({ signOutAndClear: jest.fn() }));

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { mutations: { retry: false, gcTime: Infinity } } })}
  >
    {children}
  </QueryClientProvider>
);

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(signOutAndClear).mockResolvedValue();
});

describe('useDeleteAccount', () => {
  it.each([
    ['done (204)', undefined],
    ['started in the background (202)', { saga_id: 's1' }],
  ])('signs out when the deletion is %s', async (_name, reply) => {
    jest.mocked(deleteMe).mockResolvedValue(reply);
    const { result } = await renderHook(() => useDeleteAccount(), { wrapper });

    await act(() => result.current.mutateAsync('step-up-tok'));

    expect(deleteMe).toHaveBeenCalledWith('step-up-tok');
    expect(signOutAndClear).toHaveBeenCalledTimes(1);
  });

  it.each(['home_has_members', 'account_deleting', 'account_delete_unavailable'])(
    'stays signed in when the backend refuses with %s',
    async (code) => {
      jest.mocked(deleteMe).mockRejectedValue(new ApiError(409, 'x', { detail: 'x', code }));
      const { result } = await renderHook(() => useDeleteAccount(), { wrapper });

      await act(() => result.current.mutateAsync().catch(() => undefined));

      expect(signOutAndClear).not.toHaveBeenCalled();
      await waitFor(() => expect(result.current.isError).toBe(true));
    },
  );
});
