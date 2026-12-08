import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Share } from 'react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import {
  createInvite,
  fetchCurrentHome,
  fetchMembers,
  fetchProvinces,
  leaveHome,
  removeMember,
  setMemberDetail,
} from '@/features/household/api';
import { householdKeys } from '@/features/household/queries';
import type { Home, Member } from '@/features/household/schemas';
import '@/i18n';
import { useAuthStore } from '@/stores/auth-store';
import { useSnackbarStore } from '@/stores/snackbar-store';

import { HomeSettingsScreen } from './home';

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), replace: jest.fn() }),
}));

jest.mock('@/features/household/api', () => ({
  createInvite: jest.fn(),
  fetchCurrentHome: jest.fn(),
  fetchMembers: jest.fn(),
  fetchProvinces: jest.fn(),
  leaveHome: jest.fn(),
  removeMember: jest.fn(),
  setMemberDetail: jest.fn(),
  updateHome: jest.fn(),
}));

const fetchCurrentHomeMock = fetchCurrentHome as jest.Mock;
const fetchMembersMock = fetchMembers as jest.Mock;
const fetchProvincesMock = fetchProvinces as jest.Mock;
const createInviteMock = createInvite as jest.Mock;
const removeMemberMock = removeMember as jest.Mock;
const leaveHomeMock = leaveHome as jest.Mock;
const setMemberDetailMock = setMemberDetail as jest.Mock;

const ownerHome: Home = {
  id: 'h1',
  name: 'Nhà Cầu Giấy',
  role: 'owner',
  detail: 'hourly',
  isDemo: false,
  province: '01',
  profile: { type: 'apartment', area: 75, occupants: 3, billingDay: 5 },
};

const memberHome: Home = {
  ...ownerHome,
  role: 'member',
  detail: 'daily',
};

const membersList: Member[] = [
  { id: 'u1', name: 'Trần Đình', role: 'owner', detail: 'hourly' },
  { id: 'u2', name: 'Nguyễn Mai', role: 'member', detail: 'hourly' },
  { id: 'u3', name: 'Trần An', role: 'member', detail: 'daily' },
];

async function renderScreen(client?: QueryClient) {
  const queryClient =
    client ??
    new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
    });
  const renderResult = await render(
    <QueryClientProvider client={queryClient}>
      <GluestackUIProvider>
        <HomeSettingsScreen />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
  return { queryClient, renderResult };
}

beforeEach(() => {
  jest.clearAllMocks();
  useSnackbarStore.getState().hide();
  useAuthStore.getState().setSignedIn({
    id: 'u1',
    email: 'owner@example.com',
    full_name: 'Trần Đình',
    is_active: true,
    roles: [],
  });
  fetchProvincesMock.mockResolvedValue([{ code: '01', name: 'Hà Nội' }]);
  fetchMembersMock.mockResolvedValue(membersList);
  setMemberDetailMock.mockResolvedValue(undefined);
});

test('shows loading state while home query is pending', async () => {
  fetchCurrentHomeMock.mockImplementation(() => new Promise(() => {}));
  await renderScreen();
  expect(await screen.findByLabelText(/Loading|Đang tải/i)).toBeOnTheScreen();
});

test('shows error state when home query fails', async () => {
  fetchCurrentHomeMock.mockRejectedValue(new Error('boom'));
  await renderScreen();
  expect(await screen.findByText(/Something went wrong|Có lỗi/i)).toBeOnTheScreen();
});

test('owner creates and shares an invite code via Share.share', async () => {
  fetchCurrentHomeMock.mockResolvedValue(ownerHome);
  createInviteMock.mockResolvedValue({ code: 'K7Q4ZP1234', expires_at: '2026-12-15T00:00:00Z' });
  const shareSpy = jest
    .spyOn(Share, 'share')
    .mockResolvedValue({ action: Share.sharedAction, activityType: undefined });

  await renderScreen();

  const createBtn = await screen.findByRole('button', { name: /Create invite code|Tạo mã mời/i });
  await fireEvent.press(createBtn);

  expect(await screen.findByText('K7Q4ZP1234')).toBeOnTheScreen();

  const shareBtn = screen.getByRole('button', { name: /Share code|Chia sẻ mã/i });
  await fireEvent.press(shareBtn);

  expect(shareSpy).toHaveBeenCalledWith(
    expect.objectContaining({ message: expect.stringContaining('K7Q4ZP1234') }),
  );
  shareSpy.mockRestore();
});

test('owner removes a member only after ConfirmDialog confirm and invalidates members query', async () => {
  fetchCurrentHomeMock.mockResolvedValue(ownerHome);
  removeMemberMock.mockResolvedValue(undefined);

  const { queryClient } = await renderScreen();
  const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');

  const memberRow = await screen.findByRole('button', { name: /Nguyễn Mai/ });
  await fireEvent.press(memberRow);

  const removeRow = await screen.findByRole('button', { name: /Remove from home|Xoá khỏi nhà/i });
  await fireEvent.press(removeRow);

  // Danger action has NOT fired before ConfirmDialog confirm
  expect(removeMemberMock).not.toHaveBeenCalled();

  const confirmBtn = await screen.findByRole('button', { name: /Remove member|Xoá khỏi nhà/i });
  await fireEvent.press(confirmBtn);

  await waitFor(() => {
    expect(removeMemberMock).toHaveBeenCalledWith('u2');
  });
  expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: householdKeys.members('h1') });
});

test('last-owner leave is blocked with an inline message and never calls leaveHome', async () => {
  fetchCurrentHomeMock.mockResolvedValue(ownerHome);
  await renderScreen();

  const leaveRow = await screen.findByRole('button', { name: /Leave home|Rời nhà/i });
  await fireEvent.press(leaveRow);

  expect(await screen.findByText(/only owner|chủ nhà duy nhất/i)).toBeOnTheScreen();
  expect(leaveHomeMock).not.toHaveBeenCalled();
});

test('non-owner does not see edit pencil, invite card, or member remove controls', async () => {
  useAuthStore.getState().setSignedIn({
    id: 'u2',
    email: 'member@example.com',
    full_name: 'Nguyễn Mai',
    is_active: true,
    roles: [],
  });
  fetchCurrentHomeMock.mockResolvedValue(memberHome);
  await renderScreen();

  expect(await screen.findByText('Nhà Cầu Giấy')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /Edit home details|Sửa thông tin nhà/i })).toBeNull();
  expect(screen.queryByRole('button', { name: /Create invite code|Tạo mã mời/i })).toBeNull();
  expect(screen.queryByRole('button', { name: /Trần An/ })).toBeNull();
});
