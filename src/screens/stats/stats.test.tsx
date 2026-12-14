import { devicesKeys } from '@/features/devices/queries';
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router, useRouter } from 'expo-router';
import type { ReactNode } from 'react';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { billingKeys } from '@/features/billing/queries';
import { dailyHome, home } from '@/features/household/fixtures';
import { householdKeys } from '@/features/household/queries';
import { profileKeys } from '@/lib/profile-keys';
import type { DailyStatsData, PowerSeriesData, Cohort } from '@/features/energy/schemas';
import { vnMidnight as dateStart, DAY_MS as DAY } from '@/lib/time';
import { energyKeys } from '@/features/energy/queries';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { vnDayKey } from '@/lib/format';
import { apiClient } from '@/lib/auth/session';

import { StatsScreen } from './stats-screen';
import { StatsPeersScreen } from './peers-screen';
import { StatsRoomsScreen } from './rooms-screen';
import { StatsStandbyScreen } from './standby-screen';
import { SAMPLE_POWER_SERIES } from './sample';
import { StatsUsageScreen } from './usage-screen';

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

const NOW = Date.parse('2026-11-21T04:30:00Z'); // 2026-11-21 11:30 VN

const powerDay: PowerSeriesData = {
  range: 'day',
  now: NOW,
  points: [
    { ts: Date.parse('2026-11-20T17:00:00Z'), watts: 500 },
    { ts: Date.parse('2026-11-21T00:00:00Z'), watts: 720 },
  ],
  coarsened: true,
  averageWatts: 610,
  usual: [500, 600],
  deltaVsUsual: 0.12,
};

const powerWeek: PowerSeriesData = {
  range: 'week',
  now: NOW,
  points: [
    { ts: Date.parse('2026-11-15T00:00:00Z'), watts: 400 },
    { ts: Date.parse('2026-11-21T00:00:00Z'), watts: 600 },
  ],
  coarsened: false,
  averageWatts: 500,
  usual: null,
  deltaVsUsual: null,
};

// 65 consecutive days ending 2026-11-21 so daily trend, weekly compare and cycle compare all have data.
const allDays = Array.from({ length: 65 }, (_, i) => ({
  date: vnDayKey(dateStart('2026-09-18') + i * DAY),
  value: i < 34 ? 10 : 12,
}));

const baseline = allDays.slice(0, -1).map((d, i) => ({
  date: d.date,
  watts: 135 + (i % 5) * 5,
}));

const dailyData: DailyStatsData = {
  now: NOW,
  byDay: false,
  days: allDays,
  baseline,
  today: { kwh: 6.5, typicalKwh: 6.0 },
};

const sampleCohort: Cohort = {
  cohortKey: 'vn-apt',
  period: '2026-11-20',
  homes: 35,
  days: 30,
  p10: 130,
  p33: 187,
  p66: 274,
  p90: 403,
  kwh: 200,
};

const sampleBill = {
  periodStart: '2026-11-01',
  kwh: 250,
  amountTotal: 750_000,
};

const roomDevices = [
  {
    id: 'dev-ac',
    name: 'Điều hoà',
    room: 'Phòng ngủ',
    type: 'ac',
    catalogType: 'ac',
    periodKwh: 70,
  },
  { id: 'dev-tv', name: 'TV', room: 'Phòng ngủ', type: 'tv', catalogType: 'tv', periodKwh: 20 },
  {
    id: 'dev-fridge',
    name: 'Tủ lạnh',
    room: 'Bếp',
    type: 'fridge',
    catalogType: 'fridge',
    periodKwh: 30,
  },
];
const roomForecasts = {
  status: 'available',
  data: {
    devices: [
      { deviceId: 'dev-ac', amount: 130_000 },
      { deviceId: 'dev-tv', amount: 40_000 },
    ],
  },
};

function makeClient() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  client.setQueryData(profileKeys.me, {
    id: 'u1',
    email: 'an@example.com',
    full_name: 'An',
    status: 'active',
  });
  return client;
}

function renderWithClient(ui: ReactNode, client: QueryClient) {
  return render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>{ui}</GluestackUIProvider>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue({ push: mockPush, back: mockBack });
  await i18n.changeLanguage('vi');
});

afterEach(() => {
  onlineManager.setOnline(true);
});

describe('StatsScreen', () => {
  test('shows power chart, delta badge, coarsened note, range switching and 4 links', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.powerRanges(home.id), {
      ...SAMPLE_POWER_SERIES,
      day: powerDay,
      week: powerWeek,
    });
    client.setQueryData(energyKeys.daily(home.id, false), dailyData);
    client.setQueryData(energyKeys.cohort(home.id), sampleCohort);

    await renderWithClient(<StatsScreen />, client);

    expect(await screen.findByText('610 W')).toBeTruthy();
    expect(screen.getByText('+12% so với thường lệ')).toBeTruthy();
    expect(screen.getByText(/Gộp theo giờ/)).toBeTruthy();
    expect(screen.getByText('24 giờ qua')).toBeTruthy();
    expect(screen.getByText('Theo ngày, tuần, kỳ')).toBeTruthy();
    expect(screen.getByText('Nhà tương tự')).toBeTruthy();
    expect(screen.getByText('ít hơn 62% số nhà')).toBeTruthy();
    expect(screen.getByText('Điện chờ')).toBeTruthy();
    expect(screen.getByText('Tiền điện theo thiết bị')).toBeTruthy();
    expect(screen.getByText('145 W')).toBeTruthy();

    await fireEvent.press(screen.getByRole('tab', { name: '7 ngày' }));
    expect(await screen.findByText('500 W')).toBeTruthy();
    expect(screen.queryByText('24 giờ qua')).toBeNull();
    expect(screen.getByText('Mức sử dụng')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('stats-row-usage'));
    expect(router.push).toHaveBeenCalledWith('/stats/usage');

    await fireEvent.press(screen.getByTestId('stats-row-peers'));
    expect(router.push).toHaveBeenCalledWith('/stats/peers');

    await fireEvent.press(screen.getByTestId('stats-row-standby'));
    expect(router.push).toHaveBeenCalledWith('/stats/standby');

    await fireEvent.press(screen.getByTestId('stats-row-rooms'));
    expect(router.push).toHaveBeenCalledWith('/stats/rooms');
    // Most useful first; the bill forecast lives on the money tab.
    expect(screen.getAllByTestId(/^stats-row-/).map((row) => row.props.testID)).toEqual([
      'stats-row-usage',
      'stats-row-rooms',
      'stats-row-standby',
      'stats-row-peers',
    ]);
    expect(screen.queryByText('Dự báo hóa đơn')).toBeNull();
  });

  test('names the cost link after rooms when two devices share one', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, [
      { ...roomDevices[0], id: 'a', room: 'Bếp' },
      { ...roomDevices[0], id: 'b', room: 'Bếp' },
    ]);

    await renderWithClient(<StatsScreen />, client);

    expect(await screen.findByText('Tiền điện theo phòng')).toBeTruthy();
  });

  test('keeps the device name when the room mate used nothing this cycle', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, [
      { ...roomDevices[0], id: 'a', room: 'Bếp' },
      { ...roomDevices[0], id: 'b', room: 'Bếp', periodKwh: 0 },
    ]);

    await renderWithClient(<StatsScreen />, client);

    expect(await screen.findByText('Tiền điện theo thiết bị')).toBeTruthy();
  });

  test('in daily mode shows daily kWh chart and hides range segmented control and standby', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, dailyHome);
    client.setQueryData(energyKeys.daily(home.id, true), {
      ...dailyData,
      byDay: true,
      baseline: [],
    });
    client.setQueryData(energyKeys.cohort(home.id), null);

    await renderWithClient(<StatsScreen />, client);

    expect(await screen.findByText('Nhà này chỉ chia sẻ số theo ngày.')).toBeTruthy();
    expect(screen.queryByTestId('segmented-control')).toBeNull();
    expect(screen.queryByTestId('stats-row-standby')).toBeNull();
    expect(screen.getByTestId('stats-row-usage')).toBeTruthy();
    expect(screen.getByTestId('stats-row-rooms')).toBeTruthy();
  });

  test('renders error state inside power card and keeps range control when power query fails', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    (apiClient.request as jest.Mock).mockRejectedValue(new ApiError(500, 'boom', null));

    await renderWithClient(<StatsScreen />, client);

    expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: '24h' })).toBeTruthy();
    expect(screen.getByTestId('stats-row-usage')).toBeTruthy();
  });

  test('renders offline state inside power card when first load is paused', async () => {
    onlineManager.setOnline(false);
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);

    await renderWithClient(<StatsScreen />, client);

    expect(screen.getByText(i18n.t('states.pausedTitle'))).toBeTruthy();
    expect(screen.getByRole('tab', { name: '24h' })).toBeTruthy();
  });

  test('opens the first range with readings when the 24-hour range is empty', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.powerRanges(home.id), {
      ...SAMPLE_POWER_SERIES,
      day: { ...powerDay, points: [] },
      week: powerWeek,
    });
    client.setQueryData(energyKeys.daily(home.id, false), dailyData);
    client.setQueryData(energyKeys.cohort(home.id), sampleCohort);
    await renderWithClient(<StatsScreen />, client);

    expect(await screen.findByText('500 W')).toBeTruthy();
    expect(screen.getByRole('tab', { name: '7 ngày', selected: true })).toBeTruthy();
    expect(screen.getByTestId('stats-row-usage')).toBeTruthy();
  });

  test('keeps cached data and range control when switching range while offline', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.powerRanges(home.id), {
      ...SAMPLE_POWER_SERIES,
      day: powerDay,
      week: powerWeek,
    });
    client.setQueryData(energyKeys.daily(home.id, false), dailyData);
    client.setQueryData(energyKeys.cohort(home.id), sampleCohort);

    await renderWithClient(<StatsScreen />, client);
    expect(await screen.findByText('610 W')).toBeTruthy();

    onlineManager.setOnline(false);
    await fireEvent.press(screen.getByRole('tab', { name: '7 ngày' }));

    expect(screen.getByText('500 W')).toBeTruthy();
    expect(screen.queryByText('610 W')).toBeNull();
    expect(screen.getByRole('tab', { name: '24h' })).toBeTruthy();
  });

  test('shows daily loading inside the card and keeps the statistics links', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, dailyHome);
    client.setQueryData(energyKeys.cohort(home.id), null);
    (apiClient.request as jest.Mock).mockReturnValue(new Promise(() => {}));

    await renderWithClient(<StatsScreen />, client);

    expect(screen.getByRole('progressbar', { name: 'Đang tải' })).toBeTruthy();
    expect(screen.getByTestId('stats-row-rooms')).toBeTruthy();
  });

  test('formats peer share copy as share of homes in English', async () => {
    await i18n.changeLanguage('en');
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.powerRanges(home.id), {
      ...SAMPLE_POWER_SERIES,
      day: powerDay,
      week: powerWeek,
    });
    client.setQueryData(energyKeys.daily(home.id, false), dailyData);
    client.setQueryData(energyKeys.cohort(home.id), sampleCohort);

    await renderWithClient(<StatsScreen />, client);

    expect(await screen.findByText('less than 62% of homes')).toBeTruthy();
  });

  test('shows sample preview when power series has no points in range', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.powerRanges(home.id), {
      day: {
        ...powerDay,
        points: [],
        averageWatts: null,
        usual: null,
        deltaVsUsual: null,
      },
      week: { ...powerWeek, points: [] },
      month: { ...SAMPLE_POWER_SERIES.month, points: [] },
      quarter: { ...SAMPLE_POWER_SERIES.quarter, points: [] },
    });
    client.setQueryData(energyKeys.daily(home.id, false), dailyData);
    client.setQueryData(energyKeys.cohort(home.id), sampleCohort);

    await renderWithClient(<StatsScreen />, client);

    expect(await screen.findByText('Chưa có số đo trong khoảng này')).toBeTruthy();
    expect(screen.getByTestId('preview-sample')).toBeTruthy();
  });

  test('shows sample preview in daily mode when daily stats have no whole days yet', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, dailyHome);
    client.setQueryData(energyKeys.daily(home.id, true), {
      ...dailyData,
      byDay: true,
      days: [],
      baseline: [],
    });
    client.setQueryData(energyKeys.cohort(home.id), null);

    await renderWithClient(<StatsScreen />, client);

    expect(await screen.findByText('Chưa có số đo trong khoảng này')).toBeTruthy();
    expect(screen.getByTestId('preview-sample')).toBeTruthy();
  });

  test('renders 0% without a minus sign when delta rounds to zero', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.powerRanges(home.id), {
      ...SAMPLE_POWER_SERIES,
      day: { ...powerDay, deltaVsUsual: -0.001 },
      week: powerWeek,
    });
    client.setQueryData(energyKeys.daily(home.id, false), dailyData);
    client.setQueryData(energyKeys.cohort(home.id), sampleCohort);

    await renderWithClient(<StatsScreen />, client);

    expect(await screen.findByText('0% so với thường lệ')).toBeTruthy();
    expect(screen.queryByText('−0% so với thường lệ')).toBeNull();
  });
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

describe('StatsRoomsScreen', () => {
  test('labels the legend overflow with a count of other devices', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, [
      { id: 'other', name: 'Khác', type: 'other', catalogType: 'other', room: null, periodKwh: 60 },
      ...roomDevices.map((device) => ({ ...device, room: null })),
      {
        id: 'kettle',
        name: 'Ấm đun nước',
        type: 'kettle',
        catalogType: 'kettle',
        room: null,
        periodKwh: 1,
      },
    ]);
    client.setQueryData(billingKeys.current, sampleBill);
    client.setQueryData(billingKeys.deviceForecasts, roomForecasts);

    await renderWithClient(<StatsRoomsScreen />, client);
    expect(await screen.findByText('2 thiết bị khác')).toBeOnTheScreen();
  });

  test('hides the overflow slice when its estimated cost rounds to zero đồng', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, [
      ...roomDevices.map((device) => ({ ...device, room: null })),
      {
        id: 'kettle',
        name: 'Ấm đun nước',
        type: 'kettle',
        catalogType: 'kettle',
        room: null,
        periodKwh: 0.000001,
      },
      {
        id: 'other',
        name: 'Khác',
        type: 'other',
        catalogType: 'other',
        room: null,
        periodKwh: 0.000001,
      },
    ]);
    client.setQueryData(billingKeys.current, { ...sampleBill, kwh: 120 });
    client.setQueryData(billingKeys.deviceForecasts, roomForecasts);

    await renderWithClient(<StatsRoomsScreen />, client);
    expect(await screen.findByText('~750k đ')).toBeOnTheScreen();
    expect(screen.queryByText('2 thiết bị khác')).toBeNull();
  });

  test('recalculates room spending when billing caches refresh', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, roomDevices);
    client.setQueryData(billingKeys.current, { ...sampleBill, kwh: 120, amountTotal: 600_000 });
    client.setQueryData(billingKeys.deviceForecasts, roomForecasts);

    await renderWithClient(<StatsRoomsScreen />, client);
    expect(screen.getByText(/Còn lại trong kỳ ~170k đ/)).toBeTruthy();

    await act(() => {
      client.setQueryData(billingKeys.current, { ...sampleBill, kwh: 120, amountTotal: 720_000 });
      client.setQueryData(billingKeys.deviceForecasts, {
        ...roomForecasts,
        data: {
          devices: [
            { deviceId: 'dev-ac', amount: 220_000 },
            { deviceId: 'dev-tv', amount: 40_000 },
          ],
        },
      });
    });
    expect(await screen.findByText('~720k đ')).toBeTruthy();
    expect(screen.getByText(/Còn lại trong kỳ ~260k đ/)).toBeTruthy();
  });

  test('shows month spending and remaining-cycle forecasts, then opens the device detail', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, roomDevices);
    client.setQueryData(billingKeys.current, { ...sampleBill, kwh: 120, amountTotal: 600_000 });
    client.setQueryData(billingKeys.deviceForecasts, roomForecasts);

    await renderWithClient(<StatsRoomsScreen />, client);

    expect(await screen.findByText('~600k đ')).toBeTruthy();
    expect(screen.getByText(/Còn lại trong kỳ ~170k đ/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('room-row-Phòng ngủ'));

    const acRow = await screen.findByTestId('room-device-dev-ac');
    expect(screen.getByText('Còn lại trong kỳ ~130k đ')).toBeTruthy();
    expect(screen.getByText('Còn lại trong kỳ ~40k đ')).toBeTruthy();
    await fireEvent.press(acRow);
    expect(mockPush).toHaveBeenCalledWith('/devices/dev-ac');
  });

  test('shows sample preview when there is no device spending yet', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, []);
    client.setQueryData(billingKeys.current, sampleBill);
    client.setQueryData(billingKeys.deviceForecasts, {
      status: 'available',
      data: { devices: [] },
    });

    await renderWithClient(<StatsRoomsScreen />, client);

    expect(await screen.findByText('Chưa có số liệu theo phòng')).toBeTruthy();
    expect(screen.getByTestId('preview-sample')).toBeTruthy();
  });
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

describe('StatsPeersScreen', () => {
  test('renders PeerScale and cohort percentile breakdown', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.cohort(home.id), sampleCohort);

    await renderWithClient(<StatsPeersScreen />, client);

    expect(await screen.findByText(/Dùng ít hơn/)).toBeTruthy();
    expect(screen.getByText('So với 35 nhà, 30 ngày qua')).toBeTruthy();
    expect(screen.getByTestId('peer-scale-marker')).toBeTruthy();
  });

  test('shows meter missing message when cohort.kwh is null', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.cohort(home.id), { ...sampleCohort, kwh: null });

    await renderWithClient(<StatsPeersScreen />, client);

    expect(await screen.findByText('Công tơ thiếu số nên chưa so được')).toBeTruthy();
  });

  test('shows too-small message when cohort is null', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.cohort(home.id), null);

    await renderWithClient(<StatsPeersScreen />, client);

    expect(await screen.findByText('Chưa đủ nhà tương tự để so sánh')).toBeTruthy();
  });

  test('shows sample preview when cohort is null or meter readings are missing', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.cohort(home.id), null);

    const { rerender } = await renderWithClient(<StatsPeersScreen />, client);

    expect(await screen.findByText('Chưa đủ nhà tương tự để so sánh')).toBeTruthy();
    expect(screen.getByTestId('preview-sample')).toBeTruthy();

    await act(() => {
      client.setQueryData(energyKeys.cohort(home.id), { ...sampleCohort, kwh: null });
    });
    await rerender(
      <QueryClientProvider client={client}>
        <GluestackUIProvider>
          <StatsPeersScreen />
        </GluestackUIProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('Công tơ thiếu số nên chưa so được')).toBeTruthy();
    expect(screen.getByTestId('preview-sample')).toBeTruthy();
  });
});

describe('stats sub-screens home query gating', () => {
  const screens = [
    ['StatsPeersScreen', () => <StatsPeersScreen />],
    ['StatsRoomsScreen', () => <StatsRoomsScreen />],
    ['StatsUsageScreen', () => <StatsUsageScreen />],
    ['StatsStandbyScreen', () => <StatsStandbyScreen />],
  ] as const;

  test.each(screens)('%s shows empty state when user has no home', async (_name, renderScreen) => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, null);

    await renderWithClient(renderScreen(), client);

    expect(await screen.findByText('Chưa có nhà')).toBeTruthy();
  });

  test.each(screens)('%s shows error state when home query fails', async (_name, renderScreen) => {
    const client = makeClient();
    (apiClient.request as jest.Mock).mockRejectedValue(new ApiError(500, 'boom', null));

    await renderWithClient(renderScreen(), client);

    expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeTruthy();
  });

  test.each(screens)(
    '%s shows offline state when loading the home is paused',
    async (_name, renderScreen) => {
      onlineManager.setOnline(false);
      await renderWithClient(renderScreen(), makeClient());

      expect(screen.getByText(i18n.t('states.pausedTitle'))).toBeTruthy();
    },
  );
});
