import { onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { energyKeys } from '@/features/energy/queries';
import { deleteConversations } from '@/features/copilot/api';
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
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { formatVnDayLabel } from '@/lib/format';
import { useSnackbarStore } from '@/stores/snackbar-store';
import { createTestQueryClient, renderWithProviders } from '@/test/render';
import { PrivacySettingsScreen } from '@/screens/settings/privacy-screen';

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn() }),
}));

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));

jest.mock('@/features/copilot/api', () => ({ deleteConversations: jest.fn() }));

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
  const client = createTestQueryClient();
  await renderWithProviders(<PrivacySettingsScreen />, client);
  return client;
}

afterEach(() => useSnackbarStore.getState().hide());

beforeEach(async () => {
  await i18n.changeLanguage('vi');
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
        createdAt: '2026-12-07T08:00:00+07:00',
        party: 'OpenRouter',
        purpose: 'wappi',
        data: ['daily_kwh'],
        detail: 'daily',
      },
    ],
    missing: null,
  });
  fetchHomePrivacyMock.mockResolvedValue({
    levels: [{ level: '1d', keepDays: 365, oldest: '2026-01-01' }],
    erasedBefore: null,
    canErase: true,
  });
  fetchAiHomeMock.mockResolvedValue({ aiDetailEffective: 'daily' });
  putConsentMock.mockResolvedValue({ purpose: 'wappi', granted: false });
  patchAiDetailMock.mockImplementation(async (level) => ({ aiDetailEffective: level }));
  deleteHistoryMock.mockResolvedValue(undefined);
  exportMyDataMock.mockResolvedValue(undefined);
});

test('shows loading state while privacy queries are pending', async () => {
  fetchConsentsMock.mockImplementation(() => new Promise(() => {}));
  await renderScreen();
  expect(await screen.findByLabelText(/Đang tải/i)).toBeOnTheScreen();
});

test('shows error state when consents fail to load', async () => {
  fetchConsentsMock.mockRejectedValue(new Error('fail'));
  await renderScreen();
  expect(await screen.findByText(i18n.t('errors.title'))).toBeOnTheScreen();
});

test('renders privacy banner, Wappi visibility radios, and single owner erase-history row', async () => {
  await renderScreen();
  expect(await screen.findByText(/Số liệu công tơ chỉ rời/i)).toBeOnTheScreen();
  expect(
    (await screen.findByRole('radio', { name: /Tóm tắt/i })).props.accessibilityState,
  ).toMatchObject({
    checked: true,
  });
  expect(screen.getByRole('button', { name: /Xoá lịch sử/i })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /Xoá toàn bộ dữ liệu nhà/i })).toBeNull();
});

test('non-owner does not see danger rows, sees owner-only note, and gets no saved snackbar on detail choices', async () => {
  fetchCurrentHomeMock.mockResolvedValue(memberHome);
  fetchHomePrivacyMock.mockResolvedValue({
    levels: [{ level: '1d', keepDays: 365, oldest: '2026-01-01' }],
    erasedBefore: null,
    canErase: false,
  });

  await renderScreen();
  expect(await screen.findByText(/Số liệu công tơ chỉ rời/i)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /Xoá lịch sử/i })).toBeNull();
  expect(await screen.findByText(/Chỉ chủ nhà mới đổi được/i)).toBeOnTheScreen();

  const detailedRadio = screen.getByRole('radio', { name: /Chi tiết/i });
  expect(detailedRadio.props.accessibilityState?.disabled).toBe(true);
  await fireEvent.press(detailedRadio);
  expect(patchAiDetailMock).not.toHaveBeenCalled();
  expect(putConsentMock).not.toHaveBeenCalled();
  expect(useSnackbarStore.getState().message).toBeNull();
});

test('erase history all scope explains readings and bills and never fires without ConfirmDialog confirm', async () => {
  const client = await renderScreen();
  const deletedKeys = [
    ['energy', 'h1', 'overview', true],
    ['billing', 'current'],
    ['billing', 'past'],
    ['devices', 'list'],
    energyKeys.daily('h1', true),
    energyKeys.power('h1', 'day'),
    // The erase also deletes this home's alerts and trims its plan's days (backend erase.py).
    ['alerts', 'inbox', 'h1', 'list', false],
    ['alerts', 'inbox', 'h1', 'device', 'd1'],
    ['plan', 'h1', 'current'],
  ];
  for (const key of [
    ...deletedKeys,
    ['energy', 'h2', 'overview', true],
    energyKeys.power('h2', 'day'),
    ['alerts', 'inbox', 'h2', 'list', false],
    ['plan', 'h2', 'current'],
  ]) {
    client.setQueryData(key, 'before deletion');
  }

  const eraseRow = await screen.findByRole('button', {
    name: /Xoá lịch sử/i,
  });
  await fireEvent.press(eraseRow);

  await fireEvent.press(await screen.findByRole('tab', { name: /^Tất cả$/i }));
  await fireEvent.press(screen.getByRole('button', { name: /^Tiếp tục$/i }));

  expect(deleteHistoryMock).not.toHaveBeenCalled();
  expect(await screen.findByText(/hoá đơn được tính lại/i)).toBeOnTheScreen();

  const confirmBtns = screen.getAllByRole('button', { name: /^Xoá lịch sử$/i });
  await fireEvent.press(confirmBtns[confirmBtns.length - 1]);

  await waitFor(() => {
    expect(deleteHistoryMock).toHaveBeenCalledWith(undefined);
    for (const key of deletedKeys) expect(client.getQueryData(key)).toBeUndefined();
    expect(client.getQueryData(['energy', 'h2', 'overview', true])).toBe('before deletion');
    expect(client.getQueryData(energyKeys.power('h2', 'day'))).toBe('before deletion');
    expect(client.getQueryData(['alerts', 'inbox', 'h2', 'list', false])).toBe('before deletion');
    expect(client.getQueryData(['plan', 'h2', 'current'])).toBe('before deletion');
  });
});

test('shows mapped snackbar message when a privacy mutation fails', async () => {
  putConsentMock.mockRejectedValue(
    new ApiError(403, 'forbidden', { detail: 'forbidden', code: 'home_read_only' }),
  );

  await renderScreen();
  await fireEvent.press(await screen.findByRole('switch', { name: 'Wappi' }));

  await waitFor(() => {
    expect(useSnackbarStore.getState().message).toMatch(/chỉ xem/i);
  });
});

test('changing detail while off never grants consent, including on save failure', async () => {
  fetchConsentsMock.mockResolvedValue([{ purpose: 'wappi', granted: false }]);
  fetchAiHomeMock.mockResolvedValue({ aiDetailEffective: 'hourly' });
  patchAiDetailMock.mockRejectedValueOnce(new Error('save failed'));
  await renderScreen();

  await fireEvent.press(await screen.findByRole('radio', { name: /Tóm tắt/i }));
  await waitFor(() => expect(patchAiDetailMock).toHaveBeenCalledWith('daily'));
  await waitFor(() => expect(useSnackbarStore.getState().message).toBeTruthy());
  expect(putConsentMock).not.toHaveBeenCalled();
  expect(screen.getByRole('radio', { name: /Chi tiết/i }).props.accessibilityState.checked).toBe(
    true,
  );
  expect(screen.getByRole('switch', { name: 'Wappi' }).props.accessibilityState.checked).toBe(
    false,
  );
});

test('revoking Wappi while a detail save is pending is queued, not dropped', async () => {
  fetchConsentsMock.mockResolvedValue([{ purpose: 'wappi', granted: true }]);
  let finish!: () => void;
  patchAiDetailMock.mockImplementationOnce(
    () => new Promise<void>((resolve) => (finish = resolve)),
  );
  await renderScreen();

  await fireEvent.press(await screen.findByRole('radio', { name: /Chi tiết/i }));
  const wappi = () => screen.getByRole('switch', { name: 'Wappi' });
  expect(wappi().props.accessibilityState.disabled).toBe(false);
  await fireEvent.press(wappi());
  await waitFor(() => expect(wappi().props.accessibilityState.checked).toBe(false));
  await act(async () => finish());
  await waitFor(() => expect(putConsentMock).toHaveBeenCalledWith('wappi', false));
});

test('uses the Wappi invitation and only grants consent on acceptance', async () => {
  fetchConsentsMock.mockResolvedValue([]);
  putConsentMock.mockResolvedValue({ purpose: 'wappi', granted: true });
  await renderScreen();

  await fireEvent.press(await screen.findByRole('switch', { name: 'Wappi' }));
  await fireEvent.press(
    await screen.findByRole('button', { name: i18n.t('wappi.consent.decline') }),
  );
  expect(putConsentMock).not.toHaveBeenCalled();

  await fireEvent.press(await screen.findByRole('switch', { name: 'Wappi' }));
  await fireEvent.press(
    await screen.findByRole('button', { name: i18n.t('wappi.consent.accept') }),
  );
  await waitFor(() => expect(putConsentMock).toHaveBeenCalledWith('wappi', true));
  await waitFor(() =>
    expect(screen.getByRole('switch', { name: 'Wappi' }).props.accessibilityState.checked).toBe(
      true,
    ),
  );
  expect(patchAiDetailMock).not.toHaveBeenCalled();
});

test('does not offer erasure or assume a detail level while privacy data is pending', async () => {
  fetchHomePrivacyMock.mockImplementation(() => new Promise(() => {}));
  fetchAiHomeMock.mockResolvedValue(null);
  fetchCurrentHomeMock.mockResolvedValue(null);
  fetchOutboundMock.mockImplementation(() => new Promise(() => {}));
  await renderScreen();
  await screen.findByText(i18n.t('privacy.statement'));
  expect(screen.queryByRole('button', { name: /Xoá lịch sử/i })).toBeNull();
  expect(screen.queryByRole('radio', { name: /Tóm tắt/i })).toBeNull();
  expect(screen.queryByText(i18n.t('privacy.outbound.places', { count: 0 }))).toBeNull();
  expect(screen.queryByText(i18n.t('privacy.kept.none'))).toBeNull();
});

test('requires confirmation before deleting Wappi chats from Privacy', async () => {
  await renderScreen();
  await fireEvent.press(
    await screen.findByRole('button', { name: i18n.t('wappi.history.deleteAll') }),
  );
  expect(deleteConversations).not.toHaveBeenCalled();
  expect(await screen.findByText(/Bản sao đã gửi/i)).toBeOnTheScreen();
  await fireEvent.press(
    screen.getByRole('button', { name: i18n.t('wappi.history.confirmDelete') }),
  );
  await waitFor(() => expect(deleteConversations).toHaveBeenCalledWith(undefined));
});

test('closes the delete-chats dialog with a connection message when offline', async () => {
  await renderScreen();
  await fireEvent.press(
    await screen.findByRole('button', { name: i18n.t('wappi.history.deleteAll') }),
  );
  onlineManager.setOnline(false);
  try {
    await fireEvent.press(
      screen.getByRole('button', { name: i18n.t('wappi.history.confirmDelete') }),
    );
    await waitFor(() => expect(useSnackbarStore.getState().message).toBe(i18n.t('errors.network')));
    expect(screen.queryByText(/Bản sao đã gửi/i)).toBeNull();
    expect(deleteConversations).not.toHaveBeenCalled();
  } finally {
    onlineManager.setOnline(true);
  }
});

test('closes the erase dialog with a connection message when offline', async () => {
  await renderScreen();
  await fireEvent.press(await screen.findByRole('button', { name: /Xoá lịch sử/i }));
  await fireEvent.press(await screen.findByRole('tab', { name: /^Tất cả$/i }));
  await fireEvent.press(screen.getByRole('button', { name: /^Tiếp tục$/i }));
  await screen.findByText(/hoá đơn được tính lại/i);
  onlineManager.setOnline(false);
  try {
    const confirm = screen.getAllByRole('button', { name: /^Xoá lịch sử$/i });
    await fireEvent.press(confirm[confirm.length - 1]);
    await waitFor(() => expect(useSnackbarStore.getState().message).toBe(i18n.t('errors.network')));
    expect(screen.queryByText(/hoá đơn được tính lại/i)).toBeNull();
    expect(deleteHistoryMock).not.toHaveBeenCalled();
  } finally {
    onlineManager.setOnline(true);
  }
});

test('formats the erase-before date for display while sending ISO to the API', async () => {
  await renderScreen();
  await fireEvent.press(await screen.findByRole('button', { name: /Xoá lịch sử/i }));
  await fireEvent.changeText(
    await screen.findByLabelText(i18n.t('privacy.eraseHistory.datePlaceholder')),
    '2026-01-05',
  );
  await fireEvent.press(screen.getByRole('button', { name: /^Tiếp tục$/i }));

  const formatted = formatVnDayLabel('2026-01-05', i18n.language, { dateStyle: 'medium' });
  expect(
    await screen.findByText(i18n.t('privacy.eraseHistory.dialogBodyBefore', { date: formatted })),
  ).toBeOnTheScreen();

  const confirmBtns = screen.getAllByRole('button', { name: /^Xoá lịch sử$/i });
  await fireEvent.press(confirmBtns[confirmBtns.length - 1]);
  await waitFor(() => expect(deleteHistoryMock).toHaveBeenCalledWith('2026-01-05'));
});
