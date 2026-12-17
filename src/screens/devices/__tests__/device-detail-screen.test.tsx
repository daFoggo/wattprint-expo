import { onlineManager } from '@tanstack/react-query';
import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { alertsKeys } from '@/features/alerts/queries';
import { billingKeys } from '@/features/billing/queries';
import { devicesKeys } from '@/features/devices/queries';
import { dailyHome, home } from '@/test/fixtures/household';
import { householdKeys } from '@/features/household/queries';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';
import { DeviceDetailScreen } from '@/screens/devices/device-detail-screen';
import {
  sampleDevices,
  sampleDetail,
  sampleForecasts,
  makeClient,
  wrap,
} from '@/test/fixtures/device-screen';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
}));

beforeEach(async () => {
  jest.clearAllMocks();
  onlineManager.setOnline(true);
  await i18n.changeLanguage('vi');
});

describe('DeviceDetailScreen (5.11)', () => {
  test('does not request the device list when opened with a cold list cache', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.detail('ac-id'), sampleDetail);
    client.setQueryData(billingKeys.current, { amountTotal: 780_000, kwh: 260 });
    client.setQueryData(billingKeys.deviceForecasts, {
      status: 'unavailable',
      reason: 'forecast_unavailable',
    });

    await wrap(<DeviceDetailScreen deviceId="ac-id" />, client);

    expect(screen.getByText('820 W')).toBeTruthy();
    expect(apiClient.request).not.toHaveBeenCalledWith('/energy/devices', expect.anything());
  });

  test('renders stats, daily chart with projected forecast bars, 7-day forecast, tip, and navigates to runs', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, sampleDevices);
    client.setQueryData(billingKeys.current, { amountTotal: 780_000, kwh: 260 });
    client.setQueryData(devicesKeys.detail('ac-id'), sampleDetail);
    client.setQueryData(billingKeys.deviceForecasts, {
      status: 'available',
      data: sampleForecasts,
    });

    await wrap(<DeviceDetailScreen deviceId="ac-id" />, client);

    expect(screen.getByText('820 W')).toBeTruthy();
    expect(screen.getByText('910 W')).toBeTruthy();
    expect(screen.getByText('Thường ~1.100 W')).toBeTruthy();
    expect(screen.getByText(/300\.000\s*₫/)).toBeTruthy();
    expect(screen.getByText(/41% cả nhà/)).toBeTruthy();
    expect(screen.getByTestId('bar-2026-12-08').props.className).toContain('bg-primary');
    expect(screen.getByTestId('bar-2026-12-10')).toBeTruthy();
    expect(screen.getByTestId('bar-forecast-2026-12-11')).toBeTruthy();
    expect(screen.getByText('Dự báo 7 ngày tới')).toBeTruthy();
    expect(screen.getByText('Chắc chắn cao')).toBeTruthy();
    expect(screen.getByText('Cao hơn bình thường 25% (4 tuần qua)')).toBeTruthy();
    expect(screen.getByText(/Đặt từ 26 °C trở lên/)).toBeTruthy();

    await fireEvent.press(screen.getByTestId('device-runs-row'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/devices/[id]/runs',
      params: { id: 'ac-id' },
    });
  });

  test('shows dedicated 404 screen when device is not found and navigates back to list', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, sampleDevices);
    client.setQueryData(billingKeys.current, { amountTotal: 780_000, kwh: 260 });
    client.setQueryData(billingKeys.deviceForecasts, {
      status: 'unavailable',
      reason: 'forecast_unavailable',
    });
    (apiClient.request as jest.Mock).mockRejectedValueOnce(
      new ApiError(404, 'Not found', { code: 'device_not_found' }),
    );

    await wrap(<DeviceDetailScreen deviceId="missing-id" />, client);

    expect(await screen.findByText('Không tìm thấy thiết bị')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Về danh sách' }));
    expect(router.replace).toHaveBeenCalledWith('/devices');
  });

  test('hides watts badge, avg-on card, and runs link for a daily member', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, dailyHome);
    client.setQueryData(devicesKeys.list, sampleDevices);
    client.setQueryData(billingKeys.current, { amountTotal: 780_000, kwh: 260 });
    client.setQueryData(devicesKeys.detail('ac-id'), {
      ...sampleDetail,
      on: null,
      watts: null,
      power: [],
      cycles: [],
    });
    client.setQueryData(billingKeys.deviceForecasts, {
      status: 'unavailable',
      reason: 'forecast_unavailable',
    });

    await wrap(<DeviceDetailScreen deviceId="ac-id" />, client);

    expect(screen.getByText('Nhà này chỉ chia sẻ số theo ngày.')).toBeTruthy();
    expect(screen.queryByText('TB khi bật')).toBeNull();
    expect(screen.queryByText('820 W')).toBeNull();
    expect(screen.queryByTestId('device-runs-row')).toBeNull();
    expect(screen.getByText('Cần ít nhất 7 ngày đủ số đo để dự báo.')).toBeTruthy();
  });

  test('lets a daily member set a daily watch in the sheet without navigating away', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, dailyHome);
    client.setQueryData(devicesKeys.list, sampleDevices);
    client.setQueryData(billingKeys.current, { amountTotal: 780_000, kwh: 260 });
    client.setQueryData(devicesKeys.detail('ac-id'), { ...sampleDetail, on: null, watts: null });
    client.setQueryData(alertsKeys.device(dailyHome.id, 'ac-id'), []);
    client.setQueryData(alertsKeys.watches(dailyHome.id), []);
    client.setQueryData(billingKeys.deviceForecasts, {
      status: 'unavailable',
      reason: 'forecast_unavailable',
    });

    await wrap(<DeviceDetailScreen deviceId="ac-id" />, client);

    await fireEvent.press(screen.getByRole('button', { name: i18n.t('alerts.device.title') }));
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByText(i18n.t('alerts.add.templates.device_kwh_today.title'))).toBeTruthy();
    expect(screen.queryByRole('switch')).toBeNull();
  });

  test('opens on/off switches and threshold setup inside the sheet without navigating away', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, sampleDevices);
    client.setQueryData(devicesKeys.detail('ac-id'), sampleDetail);
    client.setQueryData(alertsKeys.device(home.id, 'ac-id'), []);
    client.setQueryData(alertsKeys.watches(home.id), []);

    await wrap(<DeviceDetailScreen deviceId="ac-id" />, client);
    await fireEvent.press(screen.getByRole('button', { name: i18n.t('alerts.device.title') }));

    expect(screen.getByText(i18n.t('alerts.device.on'))).toBeTruthy();
    await fireEvent.press(screen.getByText(i18n.t('alerts.add.templates.device_run_min.title')));
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: i18n.t('alerts.add.save') })).toBeTruthy();
  });

  test('lists every anomaly of this device, cleared ones included, with mark-seen on open ones', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, sampleDevices);
    client.setQueryData(billingKeys.current, { amountTotal: 780_000, kwh: 260 });
    client.setQueryData(devicesKeys.detail('ac-id'), sampleDetail);
    client.setQueryData(alertsKeys.watches(home.id), []);
    const anomaly = {
      id: '01234567-89ab-4def-a123-456789abcdef',
      kind: 'device_anomaly' as const,
      severity: 'warning' as const,
      status: 'open' as const,
      ts: Date.parse('2026-12-10T01:00:00Z'),
      device: { id: 'ac-id', name: 'Điều hòa phòng ngủ', type: 'ac' },
      payload: { signal: 'daily', value: 6, usual: 2, excess_vnd: 12000 },
      feedback: null,
    };
    client.setQueryData(alertsKeys.device(home.id, 'ac-id'), [
      anomaly,
      { ...anomaly, id: '11234567-89ab-4def-a123-456789abcdef', status: 'resolved' as const },
    ]);
    client.setQueryData(billingKeys.deviceForecasts, {
      status: 'unavailable',
      reason: 'forecast_unavailable',
    });

    await wrap(<DeviceDetailScreen deviceId="ac-id" />, client);

    // One compact row each; the figures and actions wait in the row's sheet.
    const rows = screen.getAllByRole('button', { name: new RegExp(i18n.t('alerts.signal.daily')) });
    expect(rows).toHaveLength(2);
    expect(screen.getByText(new RegExp(i18n.t('alerts.resolved')))).toBeTruthy();
    expect(screen.queryByText(i18n.t('alerts.markSeen'))).toBeNull();

    await fireEvent.press(rows[0]!);

    expect(screen.getByText(i18n.t('alerts.markSeen'))).toBeTruthy();
    expect(screen.getByText('6 kWh')).toBeTruthy();
    expect(screen.getByText('2 kWh')).toBeTruthy();
  });

  test('shows tariff message for tariff_not_found instead of the 7-day readings message', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, sampleDevices);
    client.setQueryData(billingKeys.current, null);
    client.setQueryData(devicesKeys.detail('ac-id'), sampleDetail);
    client.setQueryData(billingKeys.deviceForecasts, {
      status: 'unavailable',
      reason: 'tariff_not_found',
    });

    await wrap(<DeviceDetailScreen deviceId="ac-id" />, client);

    expect(screen.queryByText('Cần ít nhất 7 ngày đủ số đo để dự báo.')).toBeNull();
    expect(screen.getByText('Chưa có biểu giá điện cho kỳ này nên chưa thể dự báo.')).toBeTruthy();
  });

  test('shows no-home message for home_not_found instead of the 7-day readings message', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, sampleDevices);
    client.setQueryData(billingKeys.current, null);
    client.setQueryData(devicesKeys.detail('ac-id'), sampleDetail);
    client.setQueryData(billingKeys.deviceForecasts, {
      status: 'unavailable',
      reason: 'home_not_found',
    });

    await wrap(<DeviceDetailScreen deviceId="ac-id" />, client);

    expect(screen.queryByText('Cần ít nhất 7 ngày đủ số đo để dự báo.')).toBeNull();
    expect(screen.getByText('Chưa có nhà nào được thiết lập nên chưa thể dự báo.')).toBeTruthy();
  });

  test('renders error state when home query fails with no cache on detail screen', async () => {
    const client = makeClient();
    (apiClient.request as jest.Mock).mockRejectedValue(new ApiError(500, 'home boom', null));

    await wrap(<DeviceDetailScreen deviceId="ac-id" />, client);

    expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeTruthy();
    expect(screen.getByText('home boom')).toBeTruthy();
  });

  test('renders offline state when home query is paused with no cache on detail screen', async () => {
    onlineManager.setOnline(false);
    const client = makeClient();

    await wrap(<DeviceDetailScreen deviceId="ac-id" />, client);

    expect(screen.getByText(i18n.t('states.pausedTitle'))).toBeTruthy();
  });

  test('renders English copy cleanly when language is en', async () => {
    await i18n.changeLanguage('en');
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, sampleDevices);
    client.setQueryData(billingKeys.current, { amountTotal: 780_000, kwh: 260 });
    client.setQueryData(devicesKeys.detail('ac-id'), sampleDetail);
    client.setQueryData(billingKeys.deviceForecasts, {
      status: 'available',
      data: sampleForecasts,
    });

    await wrap(<DeviceDetailScreen deviceId="ac-id" />, client);

    expect(screen.getByText('Avg when on')).toBeTruthy();
    expect(screen.getByText('Next 7 days')).toBeTruthy();
    expect(screen.getByText('High certainty')).toBeTruthy();
  });
});
