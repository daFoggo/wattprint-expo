import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import '@/i18n';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { alerts, emptyAlerts } from '@/features/alerts/mock-data';
import { alertsKeys } from '@/features/alerts/queries';
import type { Alerts as AlertsData } from '@/features/alerts/schemas';
import { devices } from '@/features/devices/mock-data';
import { devicesQuery } from '@/features/devices/queries';
import { homeQuery } from '@/features/household/queries';
import type { Home } from '@/features/household/schemas';
import { HeaderActions } from '@/screens/app-header/header-actions';

import { Alerts } from './index';
import { NewAlert } from './new';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), canGoBack: () => true },
}));
jest.mock('@/features/profile/hooks/use-me', () => ({ useMe: () => ({ data: undefined }) }));

const home: Home = {
  id: 'home',
  name: 'Home',
  role: 'owner',
  detail: 'hourly',
  isDemo: false,
  province: null,
  profile: { type: null, area: null, occupants: null, billingDay: 1 },
};

const anomaly = alerts.alerts[0];
const tier = alerts.alerts[1];

async function renderScreen(children: ReactNode, data: AlertsData = alerts, homeData: Home = home) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { staleTime: Infinity, gcTime: Infinity, retry: false },
      mutations: { gcTime: Infinity },
    },
  });
  client.setQueryData(homeQuery().queryKey, homeData);
  client.setQueryData(alertsKeys.list(), data);
  client.setQueryData(devicesQuery().queryKey, devices);
  await render(
    <QueryClientProvider client={client}>
      <SafeAreaProvider>
        <GluestackUIProvider>{children}</GluestackUIProvider>
      </SafeAreaProvider>
    </QueryClientProvider>,
  );
  return () => client.getQueryData<AlertsData>(alertsKeys.list());
}

afterEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

test('opening an anomaly clears its unread flag and can record feedback', async () => {
  const getData = await renderScreen(<Alerts />);
  expect(screen.getByText('20 min ago')).toBeOnTheScreen();
  expect(screen.getByText('4 hr ago')).toBeOnTheScreen();
  expect(screen.getByText('2 days ago')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'New alert' }));
  expect(router.push).toHaveBeenCalledWith('/alerts/new');
  await fireEvent.press(screen.getByText(anomaly.title));
  const correct = await screen.findByRole('button', { name: 'Correct' });
  await waitFor(() => expect(getData()?.alerts[0].seen).toBe(true));
  expect(getData()?.alerts[1].seen).toBe(false);
  await fireEvent.press(correct);
  await waitFor(() => expect(getData()?.alerts[0].feedback).toBe('up'));
  await fireEvent.press(screen.getByRole('button', { name: 'Open device' }));
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/devices/[id]',
    params: { id: anomaly.deviceId },
  });
});

test('opening the last unread alert clears the shared bell dot', async () => {
  await renderScreen(
    <>
      <HeaderActions />
      <Alerts />
    </>,
    { ...alerts, alerts: [anomaly] },
  );
  expect(screen.getByTestId('unread-alert-indicator')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText(anomaly.title));
  await fireEvent.press(await screen.findByRole('button', { name: 'Close' }));
  await waitFor(() => expect(screen.queryByTestId('unread-alert-indicator')).toBeNull());
});

test('tier alerts offer no feedback', async () => {
  const getData = await renderScreen(<Alerts />);
  await fireEvent.press(screen.getByText(tier.title));
  await screen.findByRole('header', { name: tier.title });
  await waitFor(() => expect(getData()?.alerts[1].seen).toBe(true));
  expect(screen.queryByRole('button', { name: 'Correct' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Incorrect' })).toBeNull();
});

test('viewer can read details without adding, marking seen, giving feedback or cancelling', async () => {
  const getData = await renderScreen(<Alerts />, alerts, { ...home, role: 'viewer' });
  expect(screen.queryByRole('button', { name: 'New alert' })).toBeNull();
  expect(screen.queryByRole('button', { name: /Cancel watch/ })).toBeNull();
  await fireEvent.press(screen.getByText(anomaly.title));
  await screen.findByRole('header', { name: anomaly.title });
  expect(getData()?.alerts[0].seen).toBe(false);
  expect(screen.queryByRole('button', { name: 'Correct' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Incorrect' })).toBeNull();
});

test('watch remains until cancellation is confirmed', async () => {
  const confirm = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const getData = await renderScreen(<Alerts />);
  const watch = alerts.watches[2];
  expect(screen.getByText('Unavailable')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: `Cancel watch: ${watch.label}` }));
  expect(getData()?.watches).toContainEqual(watch);
  const buttons = confirm.mock.calls[0]?.[2];
  expect(buttons?.[0]?.style).toBe('cancel');
  expect(buttons?.[1]?.style).toBe('destructive');
  const confirmCancellation = buttons?.[1]?.onPress;
  expect(confirmCancellation).toBeDefined();
  await act(() => confirmCancellation?.());
  await waitFor(() => expect(getData()?.watches).toHaveLength(2));
  expect(getData()?.watches).not.toContainEqual(watch);
});

test('empty feed offers Wappi', async () => {
  await renderScreen(<Alerts />, emptyAlerts);
  await fireEvent.press(screen.getByRole('button', { name: 'Ask Wappi to watch' }));
  expect(router.push).toHaveBeenCalledWith('/wappi');
});

test('daily data offers only day and cycle even with a device link', async () => {
  await renderScreen(<NewAlert device="washer" />, alerts, { ...home, detail: 'daily' });
  expect(screen.getByRole('tab', { name: 'Day', selected: true })).toBeOnTheScreen();
  expect(screen.getByRole('tab', { name: 'Cycle' })).toBeOnTheScreen();
  expect(screen.queryByRole('tab', { name: 'Power' })).toBeNull();
  expect(screen.queryByRole('tab', { name: 'Device' })).toBeNull();
});

test('device link preselects the device and saves its watch', async () => {
  const getData = await renderScreen(<NewAlert device="washer" />);
  expect(screen.getByRole('tab', { name: 'Device', selected: true })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Máy giặt' }));
  expect(screen.getByRole('radio', { name: 'Máy giặt', checked: true })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('radio', { name: 'Máy giặt' }));
  await fireEvent.changeText(screen.getByLabelText('Threshold (kWh)'), '1,5');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
  expect(getData()?.watches).toHaveLength(4);
  expect(getData()?.watches.at(-1)).toMatchObject({
    deviceId: 'washer',
    status: 'active',
    label: 'Máy giặt · 1,5 kWh',
  });
});

test.each(['', '0', '-1', '1e2', '0x10', '1..5'])(
  'invalid threshold %j cannot save',
  async (value) => {
    const getData = await renderScreen(<NewAlert />);
    await fireEvent.changeText(screen.getByLabelText('Threshold (kWh)'), value);
    const save = screen.getByRole('button', { name: 'Save' });
    expect(save).toBeDisabled();
    await fireEvent.press(save);
    expect(getData()).toEqual(alerts);
    expect(router.back).not.toHaveBeenCalled();
  },
);

test('viewer cannot save via a direct form link', async () => {
  const getData = await renderScreen(<NewAlert device="washer" />, alerts, {
    ...home,
    role: 'viewer',
  });
  expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
  expect(getData()).toEqual(alerts);
});
