import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { alertsKeys } from '@/features/alerts/queries';
import { billingKeys } from '@/features/billing/queries';
import type { DeviceForecasts } from '@/features/billing/schemas';
import { devicesKeys } from '@/features/devices/queries';
import type { Device, DeviceDetail } from '@/features/devices/schemas';
import { dailyHome, home } from '@/features/household/fixtures';
import { householdKeys } from '@/features/household/queries';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';

import { DeviceDetailScreen } from './device-detail-screen';
import { DevicesScreen } from './devices-screen';
import { DeviceRunsScreen } from './device-runs-screen';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
}));

const sampleDevices: Device[] = [
  {
    id: 'other-id',
    name: 'Chưa rõ',
    type: 'unknown',
    catalogType: 'other',
    room: null,
    on: null,
    watts: null,
    todayKwh: 1.4,
    periodKwh: 120,
    confidence: 'low',
  },
  {
    id: 'fridge-id',
    name: 'Tủ lạnh',
    type: 'fridge',
    catalogType: 'fridge_freezer',
    room: 'Bếp',
    on: false,
    watts: 0,
    todayKwh: 1.5,
    periodKwh: 40,
    confidence: 'high',
  },
  {
    id: 'ac-id',
    name: 'Điều hòa phòng ngủ',
    type: 'ac',
    catalogType: 'ac',
    room: 'Phòng ngủ',
    on: true,
    watts: 820,
    todayKwh: 4.5,
    periodKwh: 100,
    confidence: 'high',
  },
];

const baseMs = Date.parse('2026-12-10T01:00:00Z'); // 08:00 VN
const sampleDetail: DeviceDetail = {
  id: 'ac-id',
  name: 'Điều hòa phòng ngủ',
  type: 'ac',
  catalogType: 'ac',
  room: 'Phòng ngủ',
  on: true,
  watts: 820,
  todayKwh: 4.5,
  periodKwh: 100,
  confidence: 'high',
  typicalW: 1100,
  tip: 'Set to 26 C',
  avgOnW: 910,
  peakW: 1350,
  homeShare: 0.41,
  days: [
    { date: '2026-12-08', kwh: 3.1, peakW: 1150, longestMin: 90 },
    { date: '2026-12-09', kwh: 4.0, peakW: 1200, longestMin: 110 },
    { date: '2026-12-10', kwh: 4.5, peakW: 1350, longestMin: 120 },
  ],
  power: [
    { ts: baseMs, watts: 0 },
    { ts: baseMs + 5 * 60_000, watts: 880 },
    { ts: baseMs + 10 * 60_000, watts: 920 },
    { ts: baseMs + 15 * 60_000, watts: 0 },
  ],
  cycles: [
    { start: baseMs + 5 * 60_000, end: baseMs + 50 * 60_000, kwh: 0.72 },
    { start: baseMs + 120 * 60_000, end: null, kwh: 0.35 },
  ],
};

const sampleForecasts: DeviceForecasts = {
  periodEnd: '2026-12-31',
  asOf: '2026-12-11',
  devices: [
    {
      deviceId: 'ac-id',
      name: 'Điều hòa phòng ngủ',
      type: 'ac',
      simulated: false,
      method: 'model',
      confidence: 'high',
      errorPct: 8.5,
      backtestDays: 28,
      nextDays: [
        { date: '2026-12-11', kwh: 4.8, kwhP10: 3.8, kwhP90: 5.9, amount: 14_400 },
        { date: '2026-12-12', kwh: 5.2, kwhP10: 4.1, kwhP90: 6.4, amount: 15_600 },
      ],
      kwh: 96,
      kwhP10: 82,
      kwhP90: 112,
      amount: 288_000,
      explain: {
        usualKwhDay: 4.0,
        forecastKwhDay: 5.0,
        explainable: true,
        factors: [
          {
            key: 'temperature',
            kwhDay: 0.8,
            amount: 2400,
            now: 34.5,
            before: 30.2,
            recentTemp: null,
            usualTemp: null,
          },
        ],
        busiest: { date: '2026-12-12', kwh: 5.2, kwhP10: 4.1, kwhP90: 6.4, amount: 15_600 },
      },
      advice: [
        {
          key: 'fewer_runs',
          savedKwh: 6.5,
          savedAmount: 19_500,
          avoidsTier: 6,
          params: { runs_per_week: 5, kwh_per_run: 1.3 },
        },
      ],
    },
  ],
};

function makeClient() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  client.setQueryData(['profile', 'me'], {
    id: 'u1',
    email: 'user@example.com',
    full_name: 'Minh An',
  });
  return client;
}

function wrap(ui: React.ReactElement, client: QueryClient) {
  return render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>{ui}</GluestackUIProvider>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  onlineManager.setOnline(true);
  await i18n.changeLanguage('vi');
});

describe('DevicesScreen (5.10)', () => {
  test('reprices devices when the shared bill cache is updated', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, sampleDevices);
    client.setQueryData(billingKeys.current, { amountTotal: 780_000, kwh: 260 });

    await wrap(<DevicesScreen />, client);
    expect(screen.getByText('300k đ')).toBeTruthy();

    await act(() => {
      client.setQueryData(billingKeys.current, { amountTotal: 1_560_000, kwh: 260 });
    });
    expect(await screen.findByText('600k đ')).toBeTruthy();
  });

  test('lists devices sorted by cost, supports search and navigation', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, sampleDevices);
    client.setQueryData(billingKeys.current, { amountTotal: 780_000, kwh: 260 });

    await wrap(<DevicesScreen />, client);

    const rows = screen.getAllByTestId(/^device-row-/);
    expect(rows.map((node) => node.props.testID)).toEqual([
      'device-row-ac-id',
      'device-row-fridge-id',
      'device-row-other-id',
    ]);
    expect(screen.getByText('820 W · đang bật')).toBeTruthy();
    expect(screen.getByText('820 W · đang bật').props.className.split(/\s+/)).toContain(
      'text-primary-strong',
    );
    expect(screen.getAllByTestId('list-row-chevron')).toHaveLength(3);
    expect(screen.getByText('Bếp')).toBeTruthy();
    expect(screen.getByText('Wappi đang học')).toBeTruthy();
    expect(screen.getByText('300k đ')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('device-row-ac-id'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/devices/[id]',
      params: { id: 'ac-id' },
    });

    const input = screen.getByLabelText('Tìm thiết bị');
    await fireEvent.changeText(input, 'tủ lạnh');
    expect(screen.getAllByTestId(/^device-row-/)).toHaveLength(1);
    expect(screen.getByTestId('device-row-fridge-id')).toBeTruthy();

    await fireEvent.changeText(input, 'không tồn tại');
    expect(screen.getByText('Không có thiết bị tên này')).toBeTruthy();
  });

  test('hides live watts and running state for a daily member', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, dailyHome);
    client.setQueryData(
      devicesKeys.list,
      sampleDevices.map((device) => ({ ...device, on: null, watts: null })),
    );
    client.setQueryData(billingKeys.current, { amountTotal: 780_000, kwh: 260 });

    await wrap(<DevicesScreen />, client);

    expect(screen.getByText('Nhà này chỉ chia sẻ số theo ngày.')).toBeTruthy();
    expect(screen.queryByText(/820 W/)).toBeNull();
    expect(screen.getByText('Phòng ngủ')).toBeTruthy();
  });

  test('renders empty state for a new home with no detected devices', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, []);
    client.setQueryData(billingKeys.current, null);

    await wrap(<DevicesScreen />, client);

    expect(screen.getByText('Wappi đang học thiết bị nhà bạn')).toBeTruthy();
  });

  test('shows a sample preview with the empty title when no devices are detected', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, []);
    client.setQueryData(billingKeys.current, null);

    await wrap(<DevicesScreen />, client);

    expect(screen.getByRole('header', { name: i18n.t('devices.empty.title') })).toBeTruthy();
    expect(screen.getByTestId('preview-sample')).toBeTruthy();
  });

  test('renders error state when initial fetch fails', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    (apiClient.request as jest.Mock).mockRejectedValue(new ApiError(500, 'boom', null));

    await wrap(<DevicesScreen />, client);

    expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeTruthy();
  });

  test('renders error state with retry when home query fails with no cache', async () => {
    const client = makeClient();
    (apiClient.request as jest.Mock).mockRejectedValue(new ApiError(500, 'home boom', null));

    await wrap(<DevicesScreen />, client);

    expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeTruthy();
    expect(screen.getByText('home boom')).toBeTruthy();
  });

  test('renders offline state when home query is paused with no cache', async () => {
    onlineManager.setOnline(false);
    const client = makeClient();

    await wrap(<DevicesScreen />, client);

    expect(screen.getByText(i18n.t('states.pausedTitle'))).toBeTruthy();
  });
});

describe('DeviceDetailScreen (5.11)', () => {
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

  test('lets a daily member set a daily watch but not on/off events', async () => {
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

    expect(screen.getByText(i18n.t('alerts.device.title'))).toBeTruthy();
  });

  test('opens the on/off switches from the alerts row under the device card', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, sampleDevices);
    client.setQueryData(devicesKeys.detail('ac-id'), sampleDetail);
    client.setQueryData(alertsKeys.device(home.id, 'ac-id'), []);
    client.setQueryData(alertsKeys.watches(home.id), []);

    await wrap(<DeviceDetailScreen deviceId="ac-id" />, client);
    await fireEvent.press(screen.getByRole('button', { name: i18n.t('alerts.device.title') }));

    expect(screen.getByText(i18n.t('alerts.device.on'))).toBeTruthy();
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
