import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { devicesKeys } from '@/features/devices/queries';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { billingKeys } from '@/features/billing/queries';
import { home } from '@/features/household/fixtures';
import { householdKeys } from '@/features/household/queries';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';
import { StatsRoomsScreen } from '@/screens/stats/rooms-screen';
import {
  sampleBill,
  roomDevices,
  roomForecasts,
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

describe('stats sub-screens home query gating', () => {
  test('StatsRoomsScreen shows empty state when user has no home', async () => {
    const client = makeClient();
    client.setQueryData(householdKeys.home, null);

    await renderWithClient(<StatsRoomsScreen />, client);

    expect(await screen.findByText('Chưa có nhà')).toBeTruthy();
  });

  test('StatsRoomsScreen shows error state when home query fails', async () => {
    const client = makeClient();
    (apiClient.request as jest.Mock).mockRejectedValue(new ApiError(500, 'boom', null));

    await renderWithClient(<StatsRoomsScreen />, client);

    expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeTruthy();
  });

  test('StatsRoomsScreen shows offline state when loading the home is paused', async () => {
    onlineManager.setOnline(false);
    await renderWithClient(<StatsRoomsScreen />, makeClient());

    expect(screen.getByText(i18n.t('states.pausedTitle'))).toBeTruthy();
  });
});

test.each([false, true])(
  'shows calendar-month spending independently of forecast (available: %s)',
  async (available) => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
    });
    const request = jest.mocked(apiClient.request);
    request.mockRejectedValue(new Error('forecast offline'));
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, [
      { id: 'ac', name: 'AC', type: 'ac', catalogType: 'ac', room: null, periodKwh: 10 },
    ]);
    client.setQueryData(billingKeys.current, {
      amountTotal: 300_000,
      kwh: 100,
      periodStart: '2026-11-15',
      periodEnd: '2026-12-14',
    });
    if (available) {
      client.setQueryData(billingKeys.deviceForecasts, {
        status: 'available',
        data: { devices: [{ deviceId: 'ac', amount: 22_000 }], periodEnd: '2026-12-14' },
      });
    }
    await i18n.changeLanguage('en');
    try {
      await render(
        <QueryClientProvider client={client}>
          <GluestackUIProvider>
            <StatsRoomsScreen />
          </GluestackUIProvider>
        </QueryClientProvider>,
      );
      expect(await screen.findByText('This month by device')).toBeOnTheScreen();
      expect(screen.getByRole('header', { name: 'By device' })).toBeOnTheScreen();
      expect(screen.getAllByText('~30k ₫').length).toBeGreaterThan(0);
      if (available) {
        expect(screen.getByText('Remaining this cycle ~22k ₫')).toBeOnTheScreen();
      }
      expect(screen.queryByText(/52k/)).toBeNull();
    } finally {
      request.mockReset();
      client.clear();
    }
  },
);

test('names the screen after rooms when devices share one', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(devicesKeys.list, [
    { id: 'ac', name: 'AC', type: 'ac', catalogType: 'ac', room: 'Bedroom', periodKwh: 10 },
    {
      id: 'tv',
      name: 'TV',
      type: 'television',
      catalogType: 'television',
      room: 'Bedroom',
      periodKwh: 5,
    },
  ]);
  client.setQueryData(billingKeys.current, {
    amountTotal: 300_000,
    kwh: 100,
    periodStart: '2026-11-15',
    periodEnd: '2026-12-14',
  });
  client.setQueryData(billingKeys.deviceForecasts, { status: 'unavailable' });
  await i18n.changeLanguage('en');
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <StatsRoomsScreen />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
  expect(await screen.findByRole('header', { name: 'By room' })).toBeOnTheScreen();
  client.clear();
});
