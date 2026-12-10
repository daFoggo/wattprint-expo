import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { fetchCurrentHome } from '@/features/household/api';
import type { Home } from '@/features/household/schemas';
import {
  deleteHistory,
  fetchAiHome,
  fetchConsents,
  fetchHomePrivacy,
  fetchOutbound,
  patchAiDetail,
  putConsent,
} from '@/features/privacy/api';
import { exportMyData } from '@/features/privacy/export';
import '@/i18n';
import { ApiError } from '@/lib/errors';
import { useSnackbarStore } from '@/stores/snackbar-store';

import { PrivacySettingsScreen } from './privacy';

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn() }),
}));

jest.mock('@/features/household/api', () => ({
  fetchCurrentHome: jest.fn(),
}));

jest.mock('@/features/privacy/api', () => ({
  deleteHistory: jest.fn(),
  fetchAiHome: jest.fn(),
  fetchConsents: jest.fn(),
  fetchHomePrivacy: jest.fn(),
  fetchOutbound: jest.fn(),
  patchAiDetail: jest.fn(),
  putConsent: jest.fn(),
}));

jest.mock('@/features/privacy/export', () => ({
  exportMyData: jest.fn(),
}));

const fetchCurrentHomeMock = fetchCurrentHome as jest.Mock;
const fetchConsentsMock = fetchConsents as jest.Mock;
const fetchOutboundMock = fetchOutbound as jest.Mock;
const fetchHomePrivacyMock = fetchHomePrivacy as jest.Mock;
const fetchAiHomeMock = fetchAiHome as jest.Mock;
const putConsentMock = putConsent as jest.Mock;
const patchAiDetailMock = patchAiDetail as jest.Mock;
const deleteHistoryMock = deleteHistory as jest.Mock;
const exportMyDataMock = exportMyData as jest.Mock;

const ownerHome: Home = {
  id: 'h1',
  name: 'Nhà Cầu Giấy',
  role: 'owner',
  detail: 'hourly',
  isDemo: false,
  province: '01',
  profile: { type: 'apartment', area: 75, occupants: 3, billingDay: 5 },
};

const memberHome: Home = { ...ownerHome, role: 'member' };

async function renderScreen() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <PrivacySettingsScreen />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
  return client;
}

afterEach(() => useSnackbarStore.getState().hide());

beforeEach(() => {
  jest.clearAllMocks();
  useSnackbarStore.getState().hide();
  fetchCurrentHomeMock.mockResolvedValue(ownerHome);
  fetchConsentsMock.mockResolvedValue([
    { purpose: 'wappi', granted: true },
    { purpose: 'voice', granted: false },
    { purpose: 'email', granted: true },
  ]);
  fetchOutboundMock.mockResolvedValue({
    rows: [
      {
        created_at: '2026-12-07T08:00:00+07:00',
        party: 'OpenRouter',
        purpose: 'wappi',
        data: ['daily_kwh'],
        detail: 'daily',
      },
    ],
    missing: null,
  });
  fetchHomePrivacyMock.mockResolvedValue({
    levels: [{ level: '1d', keep_days: 365, oldest: '2026-01-01' }],
    erased_before: null,
    can_erase: true,
  });
  fetchAiHomeMock.mockResolvedValue({ ai_detail_effective: 'daily' });
  putConsentMock.mockResolvedValue({ purpose: 'wappi', granted: false });
  patchAiDetailMock.mockResolvedValue(undefined);
  deleteHistoryMock.mockResolvedValue(undefined);
  exportMyDataMock.mockResolvedValue(undefined);
});

test('shows loading state while privacy queries are pending', async () => {
  fetchConsentsMock.mockImplementation(() => new Promise(() => {}));
  await renderScreen();
  expect(await screen.findByLabelText(/Loading|Đang tải/i)).toBeOnTheScreen();
});

test('shows error state when consents fail to load', async () => {
  fetchConsentsMock.mockRejectedValue(new Error('fail'));
  await renderScreen();
  expect(await screen.findByText(/Something went wrong|Có lỗi/i)).toBeOnTheScreen();
});

test('renders privacy banner, Wappi visibility radios, and single owner erase-history row', async () => {
  await renderScreen();
  expect(
    await screen.findByText(/Meter readings only leave|Số liệu công tơ chỉ rời/i),
  ).toBeOnTheScreen();
  expect(
    screen.getByRole('radio', { name: /Summary|Tóm tắt/i }).props.accessibilityState,
  ).toMatchObject({
    checked: true,
  });
  expect(screen.getByRole('button', { name: /Erase history|Xoá lịch sử/i })).toBeOnTheScreen();
  expect(
    screen.queryByRole('button', { name: /Erase all home data|Xoá toàn bộ dữ liệu nhà/i }),
  ).toBeNull();
});

test('non-owner does not see danger rows, sees owner-only note, and gets no saved snackbar on detail choices', async () => {
  fetchCurrentHomeMock.mockResolvedValue(memberHome);
  fetchHomePrivacyMock.mockResolvedValue({
    levels: [{ level: '1d', keep_days: 365, oldest: '2026-01-01' }],
    erased_before: null,
    can_erase: false,
  });

  await renderScreen();
  expect(
    await screen.findByText(/Meter readings only leave|Số liệu công tơ chỉ rời/i),
  ).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /Erase history|Xoá lịch sử/i })).toBeNull();
  expect(
    screen.getByText(/Only the home owner can change|Chỉ chủ nhà mới đổi được/i),
  ).toBeOnTheScreen();

  const detailedRadio = screen.getByRole('radio', { name: /Detailed|Chi tiết/i });
  expect(detailedRadio.props.accessibilityState?.disabled).toBe(true);
  await fireEvent.press(detailedRadio);
  expect(patchAiDetailMock).not.toHaveBeenCalled();
  expect(putConsentMock).not.toHaveBeenCalled();
  expect(useSnackbarStore.getState().message).toBeNull();
});

test('erase history all scope explains readings and bills and never fires without ConfirmDialog confirm', async () => {
  await renderScreen();

  const eraseRow = await screen.findByRole('button', {
    name: /Erase history|Xoá lịch sử/i,
  });
  await fireEvent.press(eraseRow);

  await fireEvent.press(await screen.findByRole('tab', { name: /^(All|Tất cả)$/i }));
  await fireEvent.press(screen.getByRole('button', { name: /^(Continue|Tiếp tục)$/i }));

  expect(deleteHistoryMock).not.toHaveBeenCalled();
  expect(await screen.findByText(/bills rebuilt|hoá đơn được tính lại/i)).toBeOnTheScreen();

  const confirmBtns = screen.getAllByRole('button', { name: /^(Erase history|Xoá lịch sử)$/i });
  await fireEvent.press(confirmBtns[confirmBtns.length - 1]);

  await waitFor(() => {
    expect(deleteHistoryMock).toHaveBeenCalledWith(undefined);
  });
});

test('shows mapped snackbar message when a privacy mutation fails', async () => {
  putConsentMock.mockRejectedValue(
    new ApiError(403, 'forbidden', { detail: 'forbidden', code: 'home_read_only' }),
  );

  await renderScreen();
  const offRadio = await screen.findByRole('radio', { name: /None|Không/i });
  await fireEvent.press(offRadio);

  await waitFor(() => {
    expect(useSnackbarStore.getState().message).toMatch(/only view|chỉ xem/i);
  });
});
