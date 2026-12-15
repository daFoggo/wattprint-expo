import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import {
  createInvite,
  leaveHome,
  removeMember,
  setMemberDetail,
  updateHome,
} from '@/features/household/api';
import { householdKeys } from '@/features/household/queries';
import type { Home } from '@/features/household/schemas';
import {
  useCreateInvite,
  useLeaveHome,
  useRemoveMember,
  useSetMemberDetail,
  useUpdateHome,
} from '@/features/household/hooks/use-household-actions';

jest.mock('@/features/household/api', () => ({
  createInvite: jest.fn(),
  leaveHome: jest.fn(),
  removeMember: jest.fn(),
  setMemberDetail: jest.fn(),
  updateHome: jest.fn(),
}));

const removeMemberMock = removeMember as jest.Mock;
const setMemberDetailMock = setMemberDetail as jest.Mock;
const updateHomeMock = updateHome as jest.Mock;
const leaveHomeMock = leaveHome as jest.Mock;
const createInviteMock = createInvite as jest.Mock;

function makeWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

const sampleHome: Home = {
  id: 'h1',
  name: 'Nhà Cầu Giấy',
  role: 'owner',
  detail: 'hourly',
  isDemo: false,
  province: '01',
  profile: { type: 'apartment', area: 75, occupants: 3, billingDay: 5 },
};

beforeEach(() => {
  jest.clearAllMocks();
});

test('useRemoveMember removes the member and invalidates the members query', async () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  const invalidateSpy = jest.spyOn(client, 'invalidateQueries');
  removeMemberMock.mockResolvedValue(undefined);

  const { result } = await renderHook(() => useRemoveMember('h1'), {
    wrapper: makeWrapper(client),
  });

  await act(async () => {
    await result.current.mutateAsync('u2');
  });

  expect(removeMemberMock).toHaveBeenCalledWith('u2');
  expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: householdKeys.members('h1') });
});

test('useSetMemberDetail updates member detail and invalidates members query', async () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  const invalidateSpy = jest.spyOn(client, 'invalidateQueries');
  setMemberDetailMock.mockResolvedValue(undefined);

  const { result } = await renderHook(() => useSetMemberDetail('h1'), {
    wrapper: makeWrapper(client),
  });

  await act(async () => {
    await result.current.mutateAsync({ userId: 'u2', detail: 'hourly' });
  });

  expect(setMemberDetailMock).toHaveBeenCalledWith('u2', 'hourly');
  expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: householdKeys.members('h1') });
});

test('useUpdateHome patches the home and invalidates home query', async () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  const invalidateSpy = jest.spyOn(client, 'invalidateQueries');
  const updated = { ...sampleHome, name: 'Nhà mới' };
  updateHomeMock.mockResolvedValue(updated);

  const { result } = await renderHook(() => useUpdateHome(), { wrapper: makeWrapper(client) });

  await act(async () => {
    await result.current.mutateAsync({ name: 'Nhà mới' });
  });

  expect(updateHomeMock).toHaveBeenCalledWith({ name: 'Nhà mới' });
  expect(client.getQueryData(householdKeys.home)).toEqual(updated);
  expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: householdKeys.home });
});

test('useLeaveHome leaves the home and clears cached home', async () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  client.setQueryData(householdKeys.home, sampleHome);
  const invalidateSpy = jest.spyOn(client, 'invalidateQueries');
  leaveHomeMock.mockResolvedValue(undefined);

  const { result } = await renderHook(() => useLeaveHome(), { wrapper: makeWrapper(client) });

  await act(async () => {
    await result.current.mutateAsync();
  });

  expect(leaveHomeMock).toHaveBeenCalled();
  expect(client.getQueryData(householdKeys.home)).toBeNull();
  expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: householdKeys.home });
});

test('useCreateInvite calls createInvite', async () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  createInviteMock.mockResolvedValue({ code: 'K7Q4ZP1234', expires_at: '2026-12-15T00:00:00Z' });

  const { result } = await renderHook(() => useCreateInvite(), { wrapper: makeWrapper(client) });

  let invite: unknown;
  await act(async () => {
    invite = await result.current.mutateAsync();
  });

  expect(invite).toEqual({ code: 'K7Q4ZP1234', expires_at: '2026-12-15T00:00:00Z' });
});
