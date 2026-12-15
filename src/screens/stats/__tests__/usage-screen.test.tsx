import { onlineManager } from '@tanstack/react-query';
import { fireEvent, screen } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { billingKeys } from '@/features/billing/queries';
import { home } from '@/features/household/fixtures';
import { householdKeys } from '@/features/household/queries';
import { energyKeys } from '@/features/energy/queries';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';
import { StatsUsageScreen } from '@/screens/stats/usage-screen';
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

describe('StatsUsageScreen', () => {
  test('switches between Day, Week and Cycle views', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.daily(home.id, false), dailyData);
    client.setQueryData(billingKeys.current, sampleBill);

    await renderWithClient(<StatsUsageScreen />, client);

    expect(await screen.findByText('Trung bình mỗi ngày')).toBeTruthy();
    expect(screen.getAllByText('12 kWh').length).toBeGreaterThanOrEqual(1);

    await fireEvent.press(screen.getByRole('tab', { name: 'Tuần' }));
    expect(await screen.findByText('7 ngày qua so với tuần trước')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: '4 tuần' }));
    expect(await screen.findByText('Trung bình mỗi tuần')).toBeTruthy();
    expect(screen.getAllByText('84 kWh').length).toBeGreaterThanOrEqual(1);

    await fireEvent.press(screen.getByRole('tab', { name: 'Kỳ' }));
    expect(await screen.findByText('Cộng dồn kỳ này')).toBeTruthy();
  });

  test('keeps the cycle unloaded on a bill error even when daily readings are available', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.daily(home.id, false), dailyData);
    jest.mocked(apiClient.request).mockRejectedValueOnce(new ApiError(503, undefined, undefined));

    await renderWithClient(<StatsUsageScreen />, client);
    await fireEvent.press(screen.getByRole('tab', { name: 'Kỳ' }));

    expect(await screen.findByText('Thử lại')).toBeTruthy();
    expect(screen.queryByText('Cộng dồn kỳ này')).toBeNull();
  });

  test.each([
    [{ ...sampleBill, periodStart: '2026-11-15' }, '84 kWh'],
    [null, '252 kWh'],
  ])('uses the bill start or the calendar month when no bill exists (%p)', async (bill, total) => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.daily(home.id, false), dailyData);
    client.setQueryData(billingKeys.current, bill);

    await renderWithClient(<StatsUsageScreen />, client);
    await fireEvent.press(screen.getByRole('tab', { name: 'Kỳ' }));
    expect(screen.getAllByText(total).length).toBeGreaterThan(0);
  });

  test('shows sample previews in Day, Week and Cycle modes when readings are not ready', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.daily(home.id, false), { ...dailyData, days: [], baseline: [] });
    client.setQueryData(billingKeys.current, sampleBill);

    await renderWithClient(<StatsUsageScreen />, client);

    expect(await screen.findByText('Chưa đủ số đo')).toBeTruthy();
    expect(screen.getByTestId('preview-sample')).toBeTruthy();

    await fireEvent.press(screen.getByRole('tab', { name: 'Tuần' }));
    expect(await screen.findByText('Chưa đủ số đo')).toBeTruthy();
    expect(screen.getByText('Cần ít nhất 14 ngày trọn vẹn để so sánh theo tuần.')).toBeTruthy();
    expect(screen.getByTestId('preview-sample')).toBeTruthy();

    await fireEvent.press(screen.getByRole('tab', { name: 'Kỳ' }));
    expect(await screen.findByText('Chưa đủ số đo')).toBeTruthy();
    expect(screen.getByTestId('preview-sample')).toBeTruthy();
  });
});

describe('stats sub-screens home query gating', () => {
  test('StatsUsageScreen shows empty state when user has no home', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, null);

    await renderWithClient(<StatsUsageScreen />, client);

    expect(await screen.findByText('Chưa có nhà')).toBeTruthy();
  });

  test('StatsUsageScreen shows error state when home query fails', async () => {
    const client = makeClient();
    (apiClient.request as jest.Mock).mockRejectedValue(new ApiError(500, 'boom', null));

    await renderWithClient(<StatsUsageScreen />, client);

    expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeTruthy();
  });

  test('StatsUsageScreen shows offline state when loading the home is paused', async () => {
    onlineManager.setOnline(false);
    await renderWithClient(<StatsUsageScreen />, makeClient());

    expect(screen.getByText(i18n.t('states.pausedTitle'))).toBeTruthy();
  });
});
