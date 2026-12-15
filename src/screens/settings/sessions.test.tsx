import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { endOtherSessions, endSession, fetchSessions } from '@/features/profile/api';
import type { AccountSession } from '@/features/profile/schemas';
import { i18n } from '@/i18n';
import { useSnackbarStore } from '@/stores/snackbar-store';

import { SessionsScreen } from './sessions-screen';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));

jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
}));

jest.mock('@/features/profile/api', () => ({
  fetchSessions: jest.fn(),
  endSession: jest.fn(),
  endOtherSessions: jest.fn(),
}));

const sampleSessions: AccountSession[] = [
  {
    id: 's1',
    ip: '10.0.0.1',
    started: '2026-12-11T04:00:00Z',
    last_access: '2026-12-11T05:30:00Z',
    clients: ['wattprint-mobile'],
    current: true,
  },
  {
    id: 's2',
    ip: '10.0.0.2',
    started: '2026-12-10T10:00:00Z',
    last_access: '2026-12-11T05:00:00Z',
    clients: ['wattprint-web'],
    current: false,
  },
];

function renderSessions() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  return render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <SessionsScreen />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
}

afterEach(() => useSnackbarStore.getState().hide());

beforeEach(async () => {
  jest.clearAllMocks();
  useSnackbarStore.getState().hide();
  await i18n.changeLanguage('vi');
  jest.mocked(fetchSessions).mockResolvedValue(sampleSessions);
  jest.mocked(endSession).mockResolvedValue(undefined);
  jest.mocked(endOtherSessions).mockResolvedValue(undefined);
});

describe('SessionsScreen', () => {
  it('the current session has no end button', async () => {
    await renderSessions();

    expect(await screen.findByText('Phiên này')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Ứng dụng di động/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Trang web/ })).toBeTruthy();
  });

  it('ending a session asks first', async () => {
    await renderSessions();

    await fireEvent.press(await screen.findByRole('button', { name: /Trang web/ }));

    expect(endSession).not.toHaveBeenCalled();
    expect(await screen.findByText('Kết thúc phiên')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Đăng xuất phiên này' }));

    await waitFor(() => expect(endSession).toHaveBeenCalledWith('s2'));
  });

  it('signs out other sessions after confirmation and hides the button when only current exists', async () => {
    await renderSessions();

    await fireEvent.press(await screen.findByRole('button', { name: 'Đăng xuất nơi khác' }));
    expect(endOtherSessions).not.toHaveBeenCalled();

    const confirmButtons = await screen.findAllByRole('button', { name: 'Đăng xuất nơi khác' });
    await fireEvent.press(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => expect(endOtherSessions).toHaveBeenCalledTimes(1));

    jest.mocked(fetchSessions).mockResolvedValue([sampleSessions[0]!]);
    await renderSessions();
    expect(await screen.findByText('Phiên này')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Đăng xuất nơi khác' })).toBeNull();
  });

  it('falls back to absolute time when Intl.RelativeTimeFormat is unavailable', async () => {
    const original = Intl.RelativeTimeFormat;
    Object.defineProperty(Intl, 'RelativeTimeFormat', {
      value: undefined,
      configurable: true,
      writable: true,
    });
    try {
      await renderSessions();

      expect(await screen.findByText('Phiên này')).toBeTruthy();
      // 2026-12-11T05:30:00Z is 12:30 in Asia/Ho_Chi_Minh (UTC+7).
      expect(screen.getByText(/10\.0\.0\.1 · .*12:30/)).toBeTruthy();
    } finally {
      Object.defineProperty(Intl, 'RelativeTimeFormat', {
        value: original,
        configurable: true,
        writable: true,
      });
    }
  });
});

test('shows a date in the active locale at seven days, and relative time just before', async () => {
  const now = jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-18T05:30:00Z'));
  try {
    jest
      .mocked(fetchSessions)
      .mockResolvedValue([
        sampleSessions[0]!,
        { ...sampleSessions[1]!, last_access: '2026-12-11T05:31:00Z' },
      ]);
    await renderSessions();
    expect(await screen.findByText(/10\.0\.0\.1 · .*11.*12/)).toBeOnTheScreen();
    expect(screen.getByText('10.0.0.2 · 6 ngày trước')).toBeOnTheScreen();
  } finally {
    now.mockRestore();
  }
});

test('reuses the relative time formatter across current session rows', async () => {
  await i18n.changeLanguage('en');
  const now = jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-11T06:00:00Z'));
  const RelativeTimeFormat = Intl.RelativeTimeFormat;
  const formatter = jest
    .spyOn(Intl, 'RelativeTimeFormat')
    .mockImplementation((locale, options) => new RelativeTimeFormat(locale, options));
  try {
    await renderSessions();
    expect(await screen.findByText('10.0.0.1 · 30 minutes ago')).toBeOnTheScreen();
    expect(screen.getByText('10.0.0.2 · 1 hour ago')).toBeOnTheScreen();
    expect(formatter).toHaveBeenCalledTimes(1);
  } finally {
    formatter.mockRestore();
    now.mockRestore();
  }
});
