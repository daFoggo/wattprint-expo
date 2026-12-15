import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Share } from 'react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import {
  acceptInvite,
  createInvite,
  fetchCurrentHome,
  fetchMembers,
  fetchProvinces,
  leaveHome,
  removeMember,
  setMemberDetail,
  updateHome,
} from '@/features/household/api';
import { householdKeys } from '@/features/household/queries';
import type { Home, Member } from '@/features/household/schemas';
import { fetchMe } from '@/features/profile/api';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { useAuthStore } from '@/stores/auth-store';
import { useSnackbarStore } from '@/stores/snackbar-store';

import { HomeSettingsScreen } from './home-screen';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));

jest.mock('@/features/weather/api', () => ({ fetchWeather: jest.fn() }));

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), replace: jest.fn() }),
}));

jest.mock('@/features/profile/api', () => ({ fetchMe: jest.fn() }));

jest.mock('@/features/household/api', () => ({
  acceptInvite: jest.fn(),
  createInvite: jest.fn(),
  fetchCurrentHome: jest.fn(),
  fetchMembers: jest.fn(),
  fetchProvinces: jest.fn(),
  leaveHome: jest.fn(),
  removeMember: jest.fn(),
  setMemberDetail: jest.fn(),
  updateHome: jest.fn(),
}));

const fetchMeMock = fetchMe as jest.Mock;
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
  { id: 'u1', name: 'Trần Đình', email: null, role: 'owner', detail: 'hourly' },
  { id: 'u2', name: 'Nguyễn Mai', email: null, role: 'member', detail: 'hourly' },
  { id: 'u3', name: 'Trần An', email: null, role: 'member', detail: 'daily' },
];

async function renderScreen(client?: QueryClient) {
  const queryClient =
    client ??
    new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Infinity },
        mutations: { retry: false, gcTime: Infinity },
      },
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

afterEach(() => useSnackbarStore.getState().hide());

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
  fetchMeMock.mockRejectedValue(new Error('offline'));
  fetchProvincesMock.mockResolvedValue([{ code: '01', name: 'Hà Nội' }]);
  fetchMembersMock.mockResolvedValue(membersList);
  setMemberDetailMock.mockResolvedValue(undefined);
});

test('marks the signed-in member as you from /users/me when the store has no user (after a restart)', async () => {
  useAuthStore.getState().setSignedIn();
  fetchMeMock.mockResolvedValue({
    id: 'u1',
    email: 'owner@example.com',
    full_name: 'Trần Đình',
    is_active: true,
    roles: [],
  });
  fetchCurrentHomeMock.mockResolvedValue(ownerHome);

  await renderScreen();

  expect(await screen.findByText(/^(You|Bạn)$/)).toBeOnTheScreen();
});

test('shows loading state while home query is pending', async () => {
  fetchCurrentHomeMock.mockImplementation(() => new Promise(() => {}));
  await renderScreen();
  expect((await screen.findAllByLabelText(/Loading|Đang tải/i)).length).toBeGreaterThan(0);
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
  expect(screen.getByText(/Expires|Hết hạn/i)).toHaveTextContent(/2026/);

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

test('owner does not see the Leave home row', async () => {
  fetchCurrentHomeMock.mockResolvedValue(ownerHome);
  await renderScreen();

  expect(await screen.findByText('Nhà Cầu Giấy')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /Leave home|Rời nhà/i })).toBeNull();
});

test('owner must confirm the loss of detailed history before downgrading access', async () => {
  fetchCurrentHomeMock.mockResolvedValue(ownerHome);
  await renderScreen();
  await fireEvent.press(await screen.findByRole('button', { name: /Nguyễn Mai/ }));
  await fireEvent.press(screen.getByRole('radio', { name: /Daily only|Chỉ (xem )?theo ngày/i }));
  expect(setMemberDetailMock).not.toHaveBeenCalled();
  expect(screen.getByText(i18n.t('home.downgradeDialog.body'))).toBeOnTheScreen();
  await fireEvent.press(
    screen.getByRole('button', { name: i18n.t('home.downgradeDialog.confirm') }),
  );
  await waitFor(() => expect(setMemberDetailMock).toHaveBeenCalledWith('u2', 'daily'));
});

test('member sees Leave home row and calls leaveHome after confirming', async () => {
  useAuthStore.getState().setSignedIn({
    id: 'u2',
    email: 'member@example.com',
    full_name: 'Nguyễn Mai',
    is_active: true,
    roles: [],
  });
  fetchCurrentHomeMock.mockResolvedValue(memberHome);
  leaveHomeMock.mockResolvedValue(undefined);

  await renderScreen();

  const leaveRow = await screen.findByRole('button', { name: /Leave home|Rời nhà/i });
  await fireEvent.press(leaveRow);
  const confirmBtns = await screen.findAllByRole('button', { name: /Leave home|Rời nhà/i });
  await fireEvent.press(confirmBtns[confirmBtns.length - 1]);

  await waitFor(() => {
    expect(leaveHomeMock).toHaveBeenCalledTimes(1);
  });
});

test('a failed leave with home_read_only says the home could not be left', async () => {
  const code = 'home_read_only';
  const text = /could not leave this home|không thể rời nhà lúc này/i;
  useAuthStore.getState().setSignedIn({
    id: 'u2',
    email: 'member@example.com',
    full_name: 'Nguyễn Mai',
    is_active: true,
    roles: [],
  });
  fetchCurrentHomeMock.mockResolvedValue(memberHome);
  leaveHomeMock.mockRejectedValue(new ApiError(409, code, { code }));

  await renderScreen();

  await fireEvent.press(await screen.findByRole('button', { name: /Leave home|Rời nhà/i }));
  const confirmBtns = await screen.findAllByRole('button', { name: /Leave home|Rời nhà/i });
  await fireEvent.press(confirmBtns[confirmBtns.length - 1]);

  expect(await screen.findByText(text)).toBeOnTheScreen();
});

test('shows a snackbar when Share.share rejects, and stays silent on dismiss', async () => {
  fetchCurrentHomeMock.mockResolvedValue(ownerHome);
  createInviteMock.mockResolvedValue({ code: 'K7Q4ZP1234', expires_at: '2026-12-15T00:00:00Z' });
  const shareSpy = jest
    .spyOn(Share, 'share')
    .mockResolvedValueOnce({ action: Share.dismissedAction } as never)
    .mockRejectedValueOnce(new Error('share failed'));

  await renderScreen();

  await fireEvent.press(
    await screen.findByRole('button', { name: /Create invite code|Tạo mã mời/i }),
  );
  const shareBtn = await screen.findByRole('button', { name: /Share code|Chia sẻ mã/i });

  await fireEvent.press(shareBtn);
  expect(useSnackbarStore.getState().message).toBeNull();

  await fireEvent.press(shareBtn);
  await waitFor(() => {
    expect(useSnackbarStore.getState().message).toMatch(/Could not share|Không chia sẻ được/i);
  });
  shareSpy.mockRestore();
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

test('demo home keeps header, hides invite and members, and shows read-only banner', async () => {
  fetchCurrentHomeMock.mockResolvedValue({
    ...ownerHome,
    name: 'REFIT House 2',
    role: 'viewer',
    isDemo: true,
  });

  await renderScreen();

  expect(await screen.findByText('REFIT House 2')).toBeOnTheScreen();
  expect(await screen.findByText(/Demo home is read-only|Nhà mẫu chỉ để xem/i)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /Create invite code|Tạo mã mời/i })).toBeNull();
  expect(screen.queryByRole('button', { name: /Leave home|Rời nhà/i })).toBeNull();
  expect(fetchMembersMock).not.toHaveBeenCalled();
});

test('a large household gets a member search by name or email', async () => {
  fetchCurrentHomeMock.mockResolvedValue(ownerHome);
  fetchMembersMock.mockResolvedValue([
    ...membersList,
    ...Array.from({ length: 6 }, (_, i) => ({
      id: `x${i}`,
      name: `Khách ${i}`,
      email: i === 0 ? 'lan@example.test' : null,
      role: 'member' as const,
      detail: 'daily' as const,
    })),
  ]);
  await renderScreen();
  const search = await screen.findByLabelText(i18n.t('home.membersSearch'));
  await fireEvent.changeText(search, 'LAN@');
  expect(await screen.findByText('Khách 0')).toBeOnTheScreen();
  expect(screen.getByText('lan@example.test')).toBeOnTheScreen();
  expect(screen.queryByText('Nguyễn Mai')).toBeNull();
  await fireEvent.changeText(search, 'zzz');
  expect(await screen.findByText(i18n.t('home.membersSearchEmpty'))).toBeOnTheScreen();
});

test('a small household has no member search', async () => {
  fetchCurrentHomeMock.mockResolvedValue(ownerHome);
  await renderScreen();
  expect(await screen.findByText('Nguyễn Mai')).toBeOnTheScreen();
  expect(screen.queryByLabelText(i18n.t('home.membersSearch'))).toBeNull();
});

test('a regular demo viewer can join a home using an invite', async () => {
  fetchCurrentHomeMock.mockResolvedValue({ ...ownerHome, role: 'viewer', isDemo: true });
  jest.mocked(acceptInvite).mockResolvedValue(memberHome);
  await renderScreen();
  await fireEvent.changeText(await screen.findByLabelText(i18n.t('noHome.codeLabel')), ' ABC ');
  await fireEvent.press(screen.getByRole('button', { name: i18n.t('noHome.join') }));
  await waitFor(() => expect(acceptInvite).toHaveBeenCalledWith('ABC'));
});

test('a guest demo viewer does not get an invite form', async () => {
  const guest = {
    id: 'g1',
    email: 'demo@guest.wattprint.local',
    full_name: 'Guest',
    is_active: true,
    roles: [],
  };
  useAuthStore.getState().setSignedIn(guest);
  fetchMeMock.mockResolvedValue(guest);
  fetchCurrentHomeMock.mockResolvedValue({ ...ownerHome, role: 'viewer', isDemo: true });
  await renderScreen();
  expect(await screen.findByText(i18n.t('home.demoReadOnly'))).toBeOnTheScreen();
  expect(screen.queryByLabelText(i18n.t('noHome.codeLabel'))).toBeNull();
});

test('changing province invalidates weather for this home', async () => {
  fetchCurrentHomeMock.mockResolvedValue(ownerHome);
  fetchProvincesMock.mockResolvedValue([
    { code: '01', name: 'Hà Nội' },
    { code: '79', name: 'TP.HCM' },
  ]);
  jest.mocked(updateHome).mockResolvedValue({ ...ownerHome, province: '79' });
  const { queryClient } = await renderScreen();
  await fireEvent.press(await screen.findByRole('button', { name: i18n.t('home.editLabel') }));
  const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');
  await fireEvent.press(screen.getByRole('button', { name: /Province|Tỉnh/i }));
  await fireEvent.press(await screen.findByRole('radio', { name: 'TP.HCM' }));
  await fireEvent.press(screen.getByRole('button', { name: /Save changes|Lưu thay đổi/i }));
  await waitFor(() => expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['weather', 'h1'] }));
});
