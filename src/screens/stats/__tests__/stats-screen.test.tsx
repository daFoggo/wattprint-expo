import { onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { router, useRouter } from 'expo-router';

import { devicesKeys } from '@/features/devices/queries';
import { dailyHome, home } from '@/test/fixtures/household';
import { householdKeys } from '@/features/household/queries';
import { energyKeys } from '@/features/energy/queries';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { vnDayKey } from '@/lib/format';
import { apiClient } from '@/lib/auth/session';
import { powerRangeFixtures } from '@/test/fixtures/energy';
import { useSnackbarStore } from '@/stores/snackbar-store';
import { StatsScreen } from '@/screens/stats/stats-screen';
import {
  powerDay,
  powerWeek,
  dailyData,
  sampleCohort,
  roomDevices,
  makeClient,
  renderWithClient,
} from '@/test/fixtures/stats-screen';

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
  useSnackbarStore.getState().hide();
  onlineManager.setOnline(true);
});

describe('StatsScreen', () => {
  test('pull to refresh also refetches the devices that determine the room label', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, dailyHome);
    client.setQueryData(devicesKeys.list, roomDevices);
    client.setQueryData(energyKeys.daily(dailyHome.id, true), dailyData);
    client.setQueryData(energyKeys.cohort(dailyHome.id), sampleCohort);
    jest.mocked(apiClient.request).mockImplementation(async () => {
      throw new Error('network unavailable');
    });

    const view = await renderWithClient(<StatsScreen />, client);
    const scroller = view.container.queryAll((node) => Boolean(node.props.refreshControl))[0];
    await act(() => scroller.props.refreshControl.props.onRefresh());

    const paths = jest.mocked(apiClient.request).mock.calls.map(([path]) => path);
    jest.mocked(apiClient.request).mockReset();
    // The call history is reset together with the mock, so check the captured paths.
    expect(paths).toContain('/energy/devices');
  });

  test('shows power chart, delta badge, coarsened note, range switching and 4 links', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.powerRanges(home.id), {
      ...powerRangeFixtures,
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
      ...powerRangeFixtures,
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
      ...powerRangeFixtures,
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
      ...powerRangeFixtures,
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
      month: { ...powerRangeFixtures.month, points: [] },
      quarter: { ...powerRangeFixtures.quarter, points: [] },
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
      ...powerRangeFixtures,
      day: { ...powerDay, deltaVsUsual: -0.001 },
      week: powerWeek,
    });
    client.setQueryData(energyKeys.daily(home.id, false), dailyData);
    client.setQueryData(energyKeys.cohort(home.id), sampleCohort);

    await renderWithClient(<StatsScreen />, client);

    expect(await screen.findByText('0% so với thường lệ')).toBeTruthy();
    expect(screen.queryByText('−0% so với thường lệ')).toBeNull();
  });

  test('shows away band and note when an away period overlaps the visible range, and ignores away failures', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.powerRanges(home.id), {
      ...powerRangeFixtures,
      day: powerDay,
      week: powerWeek,
    });
    client.setQueryData(energyKeys.daily(home.id, false), dailyData);
    client.setQueryData(energyKeys.cohort(home.id), sampleCohort);
    client.setQueryData(energyKeys.away(home.id, false, vnDayKey(Date.now())), [
      {
        start: Date.parse('2026-11-17T00:00:00Z'),
        end: Date.parse('2026-11-19T00:00:00Z'),
        kind: 'away',
        confidence: 0.9,
      },
    ]);

    await renderWithClient(<StatsScreen />, client);

    // Day range (Nov 20-21) does not overlap Nov 17-19 -> no away band or note.
    expect(await screen.findByText('610 W')).toBeTruthy();
    expect(screen.queryByTestId('chart-range-band')).toBeNull();
    expect(screen.queryByText(i18n.t('stats.away.note'))).toBeNull();

    // Week range (Nov 15-21) overlaps Nov 17-19 -> band, label, and note appear.
    await fireEvent.press(screen.getByRole('tab', { name: '7 ngày' }));
    expect(await screen.findByText('500 W')).toBeTruthy();
    expect(screen.getAllByTestId('chart-range-band')).toHaveLength(1);
    expect(screen.getByText('Vắng nhà', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText(i18n.t('stats.away.note'))).toBeTruthy();
  });

  test('replaces the vs-usual chip with a neutral away chip when the range is mostly away', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.powerRanges(home.id), {
      ...powerRangeFixtures,
      day: { ...powerDay, deltaVsUsual: -0.88 },
      week: powerWeek,
    });
    client.setQueryData(energyKeys.daily(home.id, false), dailyData);
    client.setQueryData(energyKeys.cohort(home.id), sampleCohort);
    client.setQueryData(energyKeys.away(home.id, false, vnDayKey(Date.now())), [
      {
        start: Date.parse('2026-01-01T00:00:00Z'),
        end: Date.parse('2027-01-01T00:00:00Z'),
        kind: 'away',
        confidence: 0.9,
      },
    ]);

    await renderWithClient(<StatsScreen />, client);

    expect(await screen.findByText('610 W')).toBeTruthy();
    expect(screen.getAllByText('Vắng nhà', { includeHiddenElements: true }).length).toBeGreaterThan(
      1,
    );
    expect(screen.queryByText(/so với thường lệ/)).toBeNull();
  });

  test('keeps the chart healthy with no away band when /energy/away fails', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.powerRanges(home.id), {
      ...powerRangeFixtures,
      day: powerDay,
      week: powerWeek,
    });
    client.setQueryData(energyKeys.daily(home.id, false), dailyData);
    client.setQueryData(energyKeys.cohort(home.id), sampleCohort);
    jest.mocked(apiClient.request).mockRejectedValue(new ApiError(500, 'away down', null));

    await renderWithClient(<StatsScreen />, client);

    expect(await screen.findByText('610 W')).toBeTruthy();
    expect(screen.queryByTestId('chart-range-band')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Thử lại' })).toBeNull();
  });
});
