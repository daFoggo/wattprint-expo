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
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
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

test('renders privacy banner, Wappi visibility radios, and owner danger rows', async () => {
  await renderScreen();
  expect(
    await screen.findByText(/Meter readings only leave|Số liệu công tơ chỉ rời/i),
  ).toBeOnTheScreen();
  expect(
    screen.getByRole('radio', { name: /Summary|Tóm tắt/i }).props.accessibilityState,
  ).toMatchObject({
    checked: true,
  });
  expect(
    screen.getByRole('button', { name: /Erase all home data|Xoá toàn bộ dữ liệu nhà/i }),
  ).toBeOnTheScreen();
});

test('non-owner does not see danger rows', async () => {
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
    screen.queryByRole('button', { name: /Erase all home data|Xoá toàn bộ dữ liệu nhà/i }),
  ).toBeNull();
});

test('erase all home data never fires without ConfirmDialog confirm', async () => {
  await renderScreen();

  const eraseAllRow = await screen.findByRole('button', {
    name: /Erase all home data|Xoá toàn bộ dữ liệu nhà/i,
  });
  await fireEvent.press(eraseAllRow);

  // Not called yet before ConfirmDialog confirm
  expect(deleteHistoryMock).not.toHaveBeenCalled();

  const confirmBtn = await screen.findByRole('button', { name: /^(Erase all|Xoá toàn bộ)$/i });
  await fireEvent.press(confirmBtn);

  await waitFor(() => {
    expect(deleteHistoryMock).toHaveBeenCalledWith(undefined);
  });
});

test('shows mapped snackbar message when a privacy mutation fails', async () => {
  putConsentMock.mockRejectedValue(new ApiError(403, 'forbidden', { detail: 'forbidden' }));

  await renderScreen();
  const offRadio = await screen.findByRole('radio', { name: /None|Không/i });
  await fireEvent.press(offRadio);

  await waitFor(() => {
    expect(useSnackbarStore.getState().message).toMatch(/only view|chỉ xem/i);
  });
});
