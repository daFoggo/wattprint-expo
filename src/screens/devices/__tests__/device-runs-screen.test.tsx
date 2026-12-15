import { onlineManager } from '@tanstack/react-query';
import { screen } from '@testing-library/react-native';

import { devicesKeys } from '@/features/devices/queries';
import { dailyHome, home } from '@/features/household/fixtures';
import { householdKeys } from '@/features/household/queries';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';
import { DeviceRunsScreen } from '@/screens/devices/device-runs-screen';
import {
  sampleDetail,
  makeClient,
  wrap,
} from '@/screens/devices/components/device-screen-fixtures';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
}));

beforeEach(async () => {
  jest.clearAllMocks();
  onlineManager.setOnline(true);
  await i18n.changeLanguage('vi');
});

describe('DeviceRunsScreen (5.11 runs)', () => {
  test('renders 24h power line chart and newest-first cycle list in Vietnam time', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.detail('ac-id'), sampleDetail);

    await wrap(<DeviceRunsScreen deviceId="ac-id" />, client);

    expect(screen.getByText('Công suất 24 giờ qua')).toBeTruthy();
    expect(screen.getByLabelText(/Công suất 24 giờ của Điều hòa phòng ngủ/)).toBeTruthy();
    expect(screen.getByText('Từ 10:00')).toBeTruthy();
    expect(screen.getByText('Đang bật')).toBeTruthy();
    expect(screen.getByText('08:05 – 08:50')).toBeTruthy();
    expect(screen.getByText('45 phút')).toBeTruthy();
  });

  test('shows daily restriction notice and hides runs for daily members', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, dailyHome);

    await wrap(<DeviceRunsScreen deviceId="ac-id" />, client);

    expect(screen.getByText('Chỉ chia sẻ số theo ngày')).toBeTruthy();
    expect(screen.queryByText('Công suất 24 giờ qua')).toBeNull();
  });

  test('shows dedicated 404 screen when device is not found on runs route', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    (apiClient.request as jest.Mock).mockRejectedValueOnce(
      new ApiError(404, 'Not found', { code: 'device_not_found' }),
    );

    await wrap(<DeviceRunsScreen deviceId="missing-id" />, client);

    expect(await screen.findByText('Không tìm thấy thiết bị')).toBeTruthy();
  });

  test('renders error state when home query fails with no cache on runs screen', async () => {
    const client = makeClient();
    (apiClient.request as jest.Mock).mockRejectedValue(new ApiError(500, 'home boom', null));

    await wrap(<DeviceRunsScreen deviceId="ac-id" />, client);

    expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeTruthy();
    expect(screen.getByText('home boom')).toBeTruthy();
  });

  test('renders offline state when home query is paused with no cache on runs screen', async () => {
    onlineManager.setOnline(false);
    const client = makeClient();

    await wrap(<DeviceRunsScreen deviceId="ac-id" />, client);

    expect(screen.getByText(i18n.t('states.pausedTitle'))).toBeTruthy();
  });
});
