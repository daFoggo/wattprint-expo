import { onlineManager } from '@tanstack/react-query';
import { screen } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { billingKeys } from '@/features/billing/queries';
import { dailyHome, home } from '@/features/household/fixtures';
import { householdKeys } from '@/features/household/queries';
import { energyKeys } from '@/features/energy/queries';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';
import { StatsStandbyScreen } from '@/screens/stats/standby-screen';
import {
  dailyData,
  sampleBill,
  makeClient,
  renderWithClient,
} from '@/screens/stats/components/stats-screen-fixtures';

const mockPush = jest.fn();
const mockBack = jest.fn();

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useRouter: jest.fn(),
}));
jest.mock('uniwind', () => {
  const actual = jest.requireActual<typeof import('uniwind')>('uniwind');
  return {
    ...actual,
    useCSSVariable: (name: string | readonly string[]) =>
      Array.isArray(name) ? name.map(() => '10 155 84') : '10 155 84',
  };
});

beforeEach(async () => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue({ push: mockPush, back: mockBack });
  await i18n.changeLanguage('vi');
});

afterEach(() => {
  onlineManager.setOnline(true);
});

describe('StatsStandbyScreen', () => {
  test('shows median standby watts, cycle cost and tip card', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.daily(home.id, false), dailyData);
    client.setQueryData(billingKeys.current, sampleBill);

    await renderWithClient(<StatsStandbyScreen />, client);

    expect(await screen.findByText('145 W')).toBeTruthy();
    expect(screen.getByText(/mỗi 30 ngày/)).toBeTruthy();
    expect(screen.getByText('Điện chờ là gì?')).toBeTruthy();
  });

  test('shows daily blocked message for daily homes', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, dailyHome);

    await renderWithClient(<StatsStandbyScreen />, client);

    expect(
      await screen.findByText('Nhà này chỉ chia sẻ số theo ngày nên chưa có mức điện chờ.'),
    ).toBeTruthy();
  });

  test('shows sample preview when there are fewer than 7 baseline days', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.daily(home.id, false), { ...dailyData, baseline: [] });
    client.setQueryData(billingKeys.current, sampleBill);

    await renderWithClient(<StatsStandbyScreen />, client);

    expect(await screen.findByText('Cần ít nhất 7 ngày trọn vẹn để tính điện chờ.')).toBeTruthy();
    expect(screen.getAllByRole('header', { name: 'Điện chờ' }).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByTestId('preview-sample')).toBeTruthy();
  });
});

describe('stats sub-screens home query gating', () => {
  test('StatsStandbyScreen shows empty state when user has no home', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, null);

    await renderWithClient(<StatsStandbyScreen />, client);

    expect(await screen.findByText('Chưa có nhà')).toBeTruthy();
  });

  test('StatsStandbyScreen shows error state when home query fails', async () => {
    const client = makeClient();
    (apiClient.request as jest.Mock).mockRejectedValue(new ApiError(500, 'boom', null));

    await renderWithClient(<StatsStandbyScreen />, client);

    expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeTruthy();
  });

  test('StatsStandbyScreen shows offline state when loading the home is paused', async () => {
    onlineManager.setOnline(false);
    await renderWithClient(<StatsStandbyScreen />, makeClient());

    expect(screen.getByText(i18n.t('states.pausedTitle'))).toBeTruthy();
  });
});
