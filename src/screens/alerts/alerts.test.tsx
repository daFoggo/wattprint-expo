import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { alertsKeys } from '@/features/alerts/queries';
import { toWatch, watchReadSchema, type Alert } from '@/features/alerts/schemas';
import { billingKeys } from '@/features/billing/queries';
import { devices } from '@/features/devices/mock-data';
import { dailyHome, home, viewerHome } from '@/features/household/mock-data';
import { householdKeys } from '@/features/household/queries';
import type { Home } from '@/features/household/schemas';
import { statsKeys } from '@/features/stats/queries';
import { i18n } from '@/i18n';
import { ApiError, NetworkError } from '@/lib/errors';
import { apiClient } from '@/lib/session';
import { usePushPromptStore } from '@/stores/push-prompt-store';
import { useSnackbarStore } from '@/stores/snackbar-store';

import { AddWatchSheet } from './add-watch-sheet';
import { DeviceAlertOptions } from './device-alert-options';
import AlertsScreen from './index';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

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
  client.setQueryData(alertsKeys.inbox(home.id), {
    pageParams: [0],
    pages: [{ alerts: [alert], rowCount: 1, total }],
  });
  client.setQueryData(statsKeys.daily(true), { days: [] });
  client.setQueryData(billingKeys.current, null);
  client.setQueryData(billingKeys.past, []);
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <AlertsScreen />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(apiClient.request).mockReset();
  usePushPromptStore.getState().reset();
});

afterEach(() => useSnackbarStore.getState().hide());

it('lets a demo guest open an alert device without issuing a write', async () => {
  await openAlerts(viewerHome);
  expect(screen.queryByRole('button', { name: 'Add alert' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Useful' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: /Washer used more/ }));
  expect(router.push).toHaveBeenCalledWith({ pathname: '/devices/[id]', params: { id: 'washer' } });
  expect(apiClient.request).not.toHaveBeenCalled();
});

it('keeps the loaded inbox and retries a failed next page from its footer', async () => {
  jest.mocked(apiClient.request).mockRejectedValueOnce(new NetworkError('offline'));
  await openAlerts(viewerHome, 2);
  await fireEvent.press(screen.getByRole('button', { name: 'Load more' }));
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /Washer used more/ })).toBeOnTheScreen();
  expect(screen.queryByText('Couldn’t load alerts')).toBeNull();
});

const device = { ...devices[0], id: '01234567-89ab-4def-a123-456789abcdef' };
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

async function openSheet(sheet: React.ReactElement) {
  await i18n.changeLanguage('en');
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>{sheet}</GluestackUIProvider>
    </QueryClientProvider>,
  );
}

it.each(['on', 'off'])(
  'uses the existing enabled device event from the add sheet (%s)',
  async (event) => {
    const row = { ...watchRow, metric: `device_${event}` };
    request.mockImplementation(async (_path, options) => {
      if (options.method === 'POST') return options.schema.parse({ ...row, value_now: null });
      return options.schema.parse([row]);
    });
    const close = jest.fn();
    await openSheet(<AddWatchSheet home={home} initialDevice={device} onClose={close} />);
    await fireEvent.press(screen.getByText(`A device turns ${event}`));
    await fireEvent.press(screen.getByRole('button', { name: 'Save alert' }));
    await waitFor(() => expect(close).toHaveBeenCalled());
    expect(usePushPromptStore.getState().pending).toBe(true);
    expect(request.mock.calls.map(([path, options]) => [path, options.method])).toEqual([
      ['/insights/watches', undefined],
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
      device={device}
      watches={[]}
      onClose={jest.fn()}
      onAdd={jest.fn()}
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
      device={device}
      watches={[watch]}
      onClose={jest.fn()}
      onAdd={jest.fn()}
    />,
  );
  await fireEvent.press(screen.getByRole('switch', { name: 'Alert when it turns on' }));
  await waitFor(() =>
    expect(useSnackbarStore.getState().message).toBe(
      'This home is read-only. You can’t cancel alerts.',
    ),
  );
});

it('only offers bill templates for an owner with daily access', async () => {
  await openAlerts(dailyHome);
  await fireEvent.press(screen.getByRole('button', { name: 'Add alert' }));
  expect(await screen.findByText("A day's cost goes over")).toBeOnTheScreen();
  expect(screen.getByText("The cycle's bill goes over")).toBeOnTheScreen();
  expect(screen.queryByText('A device turns on')).toBeNull();
  expect(screen.queryByText('Whole-home power goes over')).toBeNull();
  expect(apiClient.request).not.toHaveBeenCalled();
});
