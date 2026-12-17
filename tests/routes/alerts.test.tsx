import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { DeviceAnomalyAlerts } from '@/features/alerts/components/device-anomaly-alerts';
import { alertsKeys } from '@/features/alerts/queries';
import { toWatch, watchReadSchema, type Alert } from '@/features/alerts/schemas';
import { billingKeys } from '@/features/billing/queries';
import { devicesKeys } from '@/features/devices/queries';
import type { DeviceDetail } from '@/features/devices/schemas';
import { overviewQuery, energyKeys } from '@/features/energy/queries';
import { devices } from '@/test/fixtures/devices';
import { dailyHome, home, viewerHome } from '@/test/fixtures/household';
import { householdKeys } from '@/features/household/queries';
import type { Home } from '@/features/household/schemas';
import { i18n } from '@/i18n';
import { ApiError, NetworkError } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';
import { usePushPromptStore } from '@/stores/push-prompt-store';
import { useSnackbarStore } from '@/stores/snackbar-store';
import { AddWatchScreen } from '@/screens/alerts/add-watch-screen';
import { DeviceAlertOptions } from '@/screens/devices/components/device-alert-options';
import AlertsScreen from '@/app/(app)/alerts';

const mockFlashList = jest.fn();
let mockManualPagination = false;
jest.mock('@shopify/flash-list', () => {
  const actual = jest.requireActual('@shopify/flash-list');
  return {
    ...actual,
    FlashList: (props: object) => {
      mockFlashList(props);
      return jest
        .requireActual<typeof import('react')>('react')
        .createElement(
          actual.FlashList,
          mockManualPagination ? { ...props, onEndReached: undefined } : props,
        );
    },
  };
});
jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
let mockParams: { watch?: string } = {};
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => mockParams,
}));

const alert: Alert = {
  id: 'alert',
  status: 'open',
  kind: 'device_anomaly',
  severity: 'warning',
  ts: Date.parse('2026-12-11T15:00:00Z'),
  payload: { signal: 'daily', value: 6, usual: 2, excess_vnd: 12000 },
  device: { id: 'washer', type: 'washer', name: 'Washer' },
  feedback: null,
};

async function openAlerts(home: Home, total = 1) {
  await i18n.changeLanguage('en');
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false, gcTime: Infinity } },
  });
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(alertsKeys.list(home.id, home.detail === 'daily'), {
    pageParams: [0],
    pages: [{ alerts: [alert], rowCount: 1, total }],
  });
  client.setQueryData(energyKeys.daily(home.id, true), { days: [] });
  client.setQueryData(billingKeys.current, null);
  client.setQueryData(billingKeys.past, []);
  const view = () => (
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <AlertsScreen />
      </GluestackUIProvider>
    </QueryClientProvider>
  );
  const { rerender } = await render(view());
  return () => rerender(view());
}

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
  mockManualPagination = false;
  jest.mocked(apiClient.request).mockReset();
  usePushPromptStore.getState().reset();
});

afterEach(() => useSnackbarStore.getState().hide());

it('uses a recyclable inbox for paginated results', async () => {
  await openAlerts(viewerHome);
  expect(await screen.findByRole('button', { name: /Washer used more/ })).toBeOnTheScreen();
  expect(mockFlashList).toHaveBeenCalledWith(
    expect.objectContaining({ onEndReached: expect.any(Function) }),
  );
});

it('lets a demo guest open an alert device without issuing a write', async () => {
  await openAlerts(viewerHome);
  expect(screen.queryByRole('button', { name: 'Add alert' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Useful' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: /Washer used more/ }));
  expect(router.push).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'View device' }));
  expect(router.push).toHaveBeenCalledWith({ pathname: '/devices/[id]', params: { id: 'washer' } });
  expect(apiClient.request).not.toHaveBeenCalled();
});

it('opens the Watching tab when a Wappi watch card links to a watch', async () => {
  mockParams = { watch: 'w1' };
  await openAlerts(viewerHome);
  expect(screen.getByRole('tab', { name: 'Watching', selected: true })).toBeOnTheScreen();
});

it('opens Watching for a watch link received while the Alerts route is mounted', async () => {
  const refreshRoute = await openAlerts(viewerHome);
  expect(screen.getByRole('tab', { name: 'Reported', selected: true })).toBeOnTheScreen();

  mockParams = { watch: 'w1' };
  await refreshRoute();

  expect(screen.getByRole('tab', { name: 'Watching', selected: true })).toBeOnTheScreen();
});

it('keeps the loaded inbox and retries a failed next page from its footer', async () => {
  // The fixed Jest viewport can reach the end before the manual button is pressed.
  mockManualPagination = true;
  jest.mocked(apiClient.request).mockRejectedValueOnce(new NetworkError('offline'));
  await openAlerts(viewerHome, 2);
  await fireEvent.press(screen.getByRole('button', { name: 'Load more' }));
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /Washer used more/ })).toBeOnTheScreen();
  expect(screen.queryByText('Couldn’t load alerts')).toBeNull();
});

const device = { ...devices[0], id: '01234567-89ab-4def-a123-456789abcdef' };
const deviceDetail: DeviceDetail = {
  ...device,
  catalogType: 'ac',
  typicalW: null,
  tip: null,
  avgOnW: 0,
  peakW: 0,
  homeShare: 0,
  days: [],
  power: [],
  cycles: [],
};
const request = jest.mocked(apiClient.request);
const watchRow = {
  id: device.id,
  device_id: device.id,
  label: device.name,
  metric: 'device_on',
  status: 'active',
  op: 'gt',
  threshold: '0',
  unit: '',
  repeat: true,
  last_value: null,
  last_checked_at: null,
  fired_at: null,
  ends_at: '2027-12-10T18:00:00+00:00',
};

async function openSheet(sheet: React.ReactElement, seed?: (client: QueryClient) => void) {
  await i18n.changeLanguage('en');
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity, staleTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
  client.setQueryData(billingKeys.current, null);
  seed?.(client);
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>{sheet}</GluestackUIProvider>
    </QueryClientProvider>,
  );
}

it('keeps daily device watches available to daily members and omits the default expiry', async () => {
  request.mockImplementationOnce(async (_path, options) =>
    options.schema.parse({ ...watchRow, metric: 'device_kwh_today', value_now: null }),
  );
  await openSheet(<AddWatchScreen deviceId={device.id} />, (client) => {
    client.setQueryData(householdKeys.home, dailyHome);
    client.setQueryData(devicesKeys.list, [device]);
    client.setQueryData(billingKeys.current, { amountTotal: 300_000, kwh: 100 });
    client.setQueryData(devicesKeys.detail(device.id), {
      ...device,
      days: [
        { kwh: 2, longestMin: 15, peakW: 500 },
        { kwh: 4, longestMin: 20, peakW: 800 },
        { kwh: 0.5, longestMin: 10, peakW: 500 },
      ],
    });
  });
  expect(screen.queryByText('A device draws too much power')).toBeNull();
  expect(screen.queryByText('A device turns on')).toBeNull();
  await fireEvent.press(screen.getByText('A device’s daily usage goes over'));
  await fireEvent.press(screen.getByRole('button', { name: 'Save alert' }));
  await waitFor(() => expect(router.back).toHaveBeenCalled());
  expect(request.mock.calls[0]?.[1].body).toEqual({
    metric: 'device_kwh_today',
    device_id: device.id,
    op: 'gt',
    label: `${device.name} daily usage`,
    threshold: 2,
    repeat: true,
  });
});

it('offers only daily watches for a device with no live reading in a live home', async () => {
  await openSheet(<AddWatchScreen deviceId={device.id} />, (client) => {
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(devicesKeys.list, [{ ...device, on: null }]);
    client.setQueryData(billingKeys.current, null);
  });
  expect(screen.getByText('A device’s daily usage goes over')).toBeOnTheScreen();
  expect(screen.queryByText('A device turns on')).toBeNull();
});

it('suggests live watts when the week has only one averaged reading', async () => {
  await openSheet(<AddWatchScreen />, (client) => {
    client.setQueryData(householdKeys.home, home);
    client.setQueryData(energyKeys.daily(home.id, false), { days: [] });
    client.setQueryData(energyKeys.power(home.id, 'week'), { points: [{ watts: 300 }] });
    client.setQueryData(overviewQuery(home.id).queryKey, { watts: 900, todayKwh: null });
    client.setQueryData(billingKeys.current, null);
    client.setQueryData(billingKeys.past, []);
    client.setQueryData(devicesKeys.list, []);
  });
  await fireEvent.press(screen.getByText('Whole-home power goes over'));
  expect(screen.getByText('900 W')).toBeOnTheScreen();
});

it('shows all device anomalies and only marks one seen from its explicit action', async () => {
  request.mockResolvedValueOnce(undefined);
  await openSheet(
    <DeviceAnomalyAlerts
      alerts={[alert, { ...alert, id: 'cleared', status: 'resolved' }]}
      homeId={home.id}
      daily={false}
      canWrite
    />,
  );
  const rows = screen.getAllByRole('button', { name: /Used more/ });
  expect(rows).toHaveLength(2);
  expect(screen.getByText(/· Cleared/)).toBeOnTheScreen();
  expect(request).not.toHaveBeenCalled();
  await fireEvent.press(rows[0]!);
  await fireEvent.press(screen.getByRole('button', { name: 'Mark as seen' }));
  expect(request).toHaveBeenCalledWith(
    '/insights/alerts/alert',
    expect.objectContaining({ method: 'PATCH' }),
  );
});

it.each(['on', 'off'])(
  'replaces the existing enabled device event from the add sheet (%s)',
  async (event) => {
    const row = { ...watchRow, metric: `device_${event}` };
    request.mockImplementation(async (path, options) => {
      if (path.includes('/energy/devices/')) throw new ApiError(404, undefined, undefined);
      if (options.method === 'DELETE') return undefined;
      if (options.method === 'POST') return options.schema.parse({ ...row, value_now: null });
      return options.schema.parse([row]);
    });
    await openSheet(<AddWatchScreen deviceId={device.id} />, (client) => {
      client.setQueryData(householdKeys.home, home);
      client.setQueryData(devicesKeys.list, [device]);
      client.setQueryData(billingKeys.current, null);
    });
    await fireEvent.press(screen.getByText(`A device turns ${event}`));
    await fireEvent.press(screen.getByRole('button', { name: 'Save alert' }));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(usePushPromptStore.getState().pending).toBe(true);
    expect(
      request.mock.calls
        .filter(([path]) => path.startsWith('/insights/watches'))
        .map(([path, options]) => [path, options.method]),
    ).toEqual([
      ['/insights/watches', undefined],
      [`/insights/watches/${device.id}`, 'DELETE'],
      ['/insights/watches', 'POST'],
    ]);
  },
);

it('enables a device event switch with the server default end date', async () => {
  request.mockResolvedValueOnce([]);
  request.mockImplementationOnce(async (_path, options) =>
    options.schema.parse({ ...watchRow, value_now: null }),
  );
  await openSheet(
    <DeviceAlertOptions
      home={home}
      device={deviceDetail}
      watches={[]}
      price={null}
      onClose={jest.fn()}
    />,
  );
  await fireEvent.press(screen.getByRole('switch', { name: 'Alert when it turns on' }));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
  expect(request.mock.calls[1]?.[1].body).toStrictEqual({
    device_id: device.id,
    metric: 'device_on',
    op: 'gt',
    threshold: 0,
    label: `${device.name} turned on`,
    repeat: true,
  });
});

it('explains that the home is read-only when stopping an event is forbidden', async () => {
  const watch = toWatch(watchReadSchema.parse(watchRow));
  request.mockImplementationOnce(async (_path, options) => options.schema.parse([watchRow]));
  request.mockRejectedValueOnce(new ApiError(403, undefined, { code: 'home_read_only' }));
  await openSheet(
    <DeviceAlertOptions
      home={home}
      device={deviceDetail}
      watches={[watch]}
      price={null}
      onClose={jest.fn()}
    />,
  );
  await fireEvent.press(screen.getByRole('switch', { name: 'Alert when it turns on' }));
  await waitFor(() =>
    expect(useSnackbarStore.getState().message).toBe(
      'This home is read-only. You can’t cancel alerts.',
    ),
  );
});

it('navigates to add-watch modal from alerts screen for a daily owner', async () => {
  await openAlerts(dailyHome);
  await fireEvent.press(screen.getByRole('button', { name: 'Add alert' }));
  expect(router.push).toHaveBeenCalledWith('/add-watch');
  expect(apiClient.request).not.toHaveBeenCalled();
});

it('shows the linked watch action once watches load for an expanded watch alert', async () => {
  request.mockImplementationOnce(async (_path, options) =>
    options.schema.parse([{ ...watchRow, label: 'Daily cap', metric: 'today_kwh', unit: 'kwh' }]),
  );
  await i18n.changeLanguage('en');
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false, gcTime: Infinity } },
  });
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(alertsKeys.list(home.id, false), {
    pageParams: [0],
    pages: [
      {
        alerts: [
          {
            ...alert,
            id: 'hit-1',
            kind: 'watch_hit',
            device: null,
            payload: {
              label: 'Daily cap',
              op: 'gt',
              unit: 'kwh',
              threshold: 4,
              value: 5,
              repeat: true,
              watch_id: watchRow.id,
            },
          },
        ],
        rowCount: 1,
        total: 1,
      },
    ],
  });
  client.setQueryData(billingKeys.current, null);
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <AlertsScreen />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
  await fireEvent.press(screen.getByRole('button', { name: /Daily cap/ }));
  expect(await screen.findByRole('button', { name: 'View watch' })).toBeOnTheScreen();
});
