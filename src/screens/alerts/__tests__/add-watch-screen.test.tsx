import { QueryClient } from '@tanstack/react-query';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { billingKeys } from '@/features/billing/queries';
import { devicesKeys } from '@/features/devices/queries';
import { energyKeys, overviewQuery, powerRangesQuery } from '@/features/energy/queries';
import { householdKeys } from '@/features/household/queries';
import { i18n } from '@/i18n';
import { apiClient } from '@/lib/auth/session';
import { AddWatchScreen } from '@/screens/alerts/add-watch-screen';
import { usePushPromptStore } from '@/stores/push-prompt-store';
import { useSnackbarStore } from '@/stores/snackbar-store';
import { devices } from '@/test/fixtures/devices';
import { dailyHome, home } from '@/test/fixtures/household';
import { renderWithProviders } from '@/test/render';

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: Infinity, retry: false, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
}

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  Redirect: ({ href }: { href: string }) => {
    const { Text } = jest.requireActual('react-native');
    return <Text>{`redirect ${href}`}</Text>;
  },
}));

const request = jest.mocked(apiClient.request);
const device = { ...devices[0]!, id: '01234567-89ab-4def-a123-456789abcdef' };
const watchRow = {
  id: '00000000-0000-4000-8000-000000000001',
  metric: 'device_kwh_today',
  device_id: device.id,
  op: 'gt',
  label: `${device.name} daily usage`,
  threshold: '2',
  unit: 'kwh',
  repeat: true,
  status: 'active',
  last_value: null,
  last_checked_at: null,
  fired_at: null,
  ends_at: '2027-12-10T18:00:00+00:00',
  value_now: null,
};

beforeEach(async () => {
  await i18n.changeLanguage('en');
  jest.clearAllMocks();
  request.mockReset();
  usePushPromptStore.getState().reset();
  useSnackbarStore.getState().hide();
});

it('saves a daily device watch and navigates back with snackbar and push prompt', async () => {
  request.mockImplementationOnce(async (_path, options) => options.schema.parse(watchRow));
  const client = makeClient();
  client.setQueryData(householdKeys.home, dailyHome);
  client.setQueryData(devicesKeys.list, [device]);
  client.setQueryData(billingKeys.current, { amountTotal: 300_000, kwh: 100 });
  client.setQueryData(devicesKeys.detail(device.id), {
    ...device,
    days: [
      { date: '2026-12-01', kwh: 2, longestMin: 15, peakW: 500 },
      { date: '2026-12-02', kwh: 4, longestMin: 20, peakW: 800 },
      { date: '2026-12-03', kwh: 0.5, longestMin: 10, peakW: 500 },
    ],
  });

  await renderWithProviders(<AddWatchScreen deviceId={device.id} />, client);

  expect(screen.queryByText('A device draws too much power')).toBeNull();
  expect(screen.queryByText('A device turns on')).toBeNull();
  await fireEvent.press(screen.getByText('A device’s daily usage goes over'));
  await fireEvent.press(screen.getByRole('button', { name: 'Save alert' }));

  await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
  expect(usePushPromptStore.getState().pending).toBe(true);
  expect(useSnackbarStore.getState().message).toBe('Alert saved');
});

it('does not dismiss while a save mutation is in flight', async () => {
  let resolveSave!: (value: unknown) => void;
  request.mockImplementationOnce(
    (_path, options) =>
      new Promise((resolve) => {
        resolveSave = (raw) => resolve(options.schema.parse(raw));
      }),
  );
  const client = makeClient();
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(energyKeys.daily(home.id, false), { days: [] });
  client.setQueryData(energyKeys.power(home.id, 'week'), { points: [{ watts: 300 }] });
  client.setQueryData(overviewQuery(home.id).queryKey, { watts: 900, todayKwh: null });
  client.setQueryData(billingKeys.current, null);
  client.setQueryData(billingKeys.past, []);
  client.setQueryData(devicesKeys.list, []);

  await renderWithProviders(<AddWatchScreen />, client);
  await fireEvent.press(screen.getByText('Whole-home power goes over'));
  await fireEvent.press(screen.getByRole('button', { name: 'Save alert' }));
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Save alert' }).props.accessibilityState,
    ).toMatchObject({ busy: true }),
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));

  expect(router.back).not.toHaveBeenCalled();
  resolveSave({ ...watchRow, metric: 'power_w', device_id: null });
  await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
});

it('handles cold device cache without crashing', async () => {
  request.mockImplementation(() => new Promise(() => {}));
  const client = makeClient();
  client.setQueryData(householdKeys.home, home);

  await renderWithProviders(<AddWatchScreen deviceId="cold-device" />, client);
  expect(screen.getByRole('header', { name: 'Add alert' })).toBeOnTheScreen();
});

it('sends a viewer who follows a link to the alerts page instead of the form', async () => {
  const client = makeClient();
  client.setQueryData(householdKeys.home, { ...dailyHome, role: 'viewer' });
  client.setQueryData(devicesKeys.list, [device]);
  await renderWithProviders(<AddWatchScreen />, client);
  expect(screen.getByText('redirect /alerts')).toBeTruthy();
});

it('reuses the warm stats week power cache without requesting /energy/series', async () => {
  request.mockImplementation(async (path, options) => {
    if (path.startsWith('/energy/series')) {
      const maxPoints = new URLSearchParams(path.split('?')[1]).get('max_points');
      return options.schema.parse(
        maxPoints === '168'
          ? [
              {
                ts: '2026-12-01T01:00:00Z',
                avg_w: 300,
                min_w: 300,
                energy_wh: 300,
                coarsened: false,
              },
              {
                ts: '2026-12-01T02:00:00Z',
                avg_w: 600,
                min_w: 600,
                energy_wh: 600,
                coarsened: false,
              },
            ]
          : [],
      );
    }
    if (path.startsWith('/expected')) return options.schema.parse([]);
    throw new Error(`Unexpected path: ${path}`);
  });
  const client = makeClient();
  await client.query(powerRangesQuery(home.id));
  request.mockClear();

  client.setQueryData(householdKeys.home, home);
  client.setQueryData(energyKeys.daily(home.id, false), { days: [] });
  client.setQueryData(billingKeys.current, null);
  client.setQueryData(billingKeys.past, []);
  client.setQueryData(devicesKeys.list, []);

  await renderWithProviders(<AddWatchScreen />, client);

  expect(screen.getByText('Whole-home power goes over')).toBeOnTheScreen();
  expect(request).not.toHaveBeenCalled();
});

it('fetches only the week power series on a cold open without stats cache', async () => {
  request.mockImplementation(async (path, options) => {
    if (path.startsWith('/energy/series')) return options.schema.parse([]);
    if (path === '/energy/overview')
      return options.schema.parse({
        live: { ts: '2026-12-01T02:00:00Z', watts: 500 },
        today: null,
      });
    throw new Error(`Unexpected path: ${path}`);
  });
  const client = makeClient();
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(energyKeys.daily(home.id, false), { days: [] });
  client.setQueryData(billingKeys.current, null);
  client.setQueryData(billingKeys.past, []);
  client.setQueryData(devicesKeys.list, []);

  await renderWithProviders(<AddWatchScreen />, client);

  expect(await screen.findByText('Whole-home power goes over')).toBeOnTheScreen();
  const seriesCalls = request.mock.calls.filter(([path]) => path.startsWith('/energy/series'));
  expect(seriesCalls).toHaveLength(1);
  expect(new URLSearchParams(seriesCalls[0]![0].split('?')[1]).get('max_points')).toBe('168');
});
