import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { router } from 'expo-router';

import '@/i18n';
import { alerts } from '@/features/alerts/mock-data';
import { alertsKeys } from '@/features/alerts/queries';
import { currentBill } from '@/features/billing/mock-data';
import { billingKeys } from '@/features/billing/queries';
import { deviceDetails, devices } from '@/features/devices/mock-data';
import { devicesKeys } from '@/features/devices/queries';
import { dailyHome, home, viewerHome } from '@/features/household/mock-data';
import { householdKeys } from '@/features/household/queries';
import { plan } from '@/features/plan/mock-data';
import { planKeys } from '@/features/plan/queries';

import { DeviceDetail } from './detail';
import { Devices } from './index';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({
  router: { dismissTo: jest.fn(), push: jest.fn() },
}));
jest.mock('@/screens/app-header/header-actions', () => ({ HeaderActions: () => null }));

const ac = deviceDetails[0];

function createClient() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(billingKeys.current, currentBill);
  client.setQueryData(alertsKeys.list(), alerts);
  client.setQueryData(planKeys.current(), plan);
  return client;
}

beforeEach(() => jest.clearAllMocks());

it('ranks devices by cost, styles only uncertain estimates, and opens a device', async () => {
  const client = createClient();
  client.setQueryData(devicesKeys.list, [...devices].reverse());
  await render(
    <QueryClientProvider client={client}>
      <Devices />
    </QueryClientProvider>,
  );

  const rows = screen.getAllByRole('button');
  expect(within(rows[0]).getByText(ac.name)).toBeOnTheScreen();
  expect(within(rows[1]).getByText('≈146k ₫')).toBeOnTheScreen();
  expect(within(rows[1]).getByTestId('device-share').props.className).toContain('border-dashed');
  expect(within(rows[0]).getByText('318k ₫')).toBeOnTheScreen();
  expect(within(rows[0]).getByTestId('device-share').props.className).not.toContain(
    'border-dashed',
  );
  expect(within(rows[0]).getByText('1,120 W')).toBeOnTheScreen();
  expect(within(rows[1]).getByText('Phòng tắm')).toBeOnTheScreen();
  expect(within(rows[3]).getByText('Several small devices')).toBeOnTheScreen();

  await fireEvent.press(rows[0]);
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/devices/[id]',
    params: { id: ac.id },
  });
});

it('returns to the device list from a missing device', async () => {
  const client = createClient();
  await render(
    <QueryClientProvider client={client}>
      <DeviceDetail id="xyz" />
    </QueryClientProvider>,
  );

  expect(await screen.findByText('Device not found')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Back to devices' }));
  expect(router.dismissTo).toHaveBeenCalledWith('/devices');
});

it('keeps daily energy and forecast while hiding live power and cycles under daily access', async () => {
  const client = createClient();
  client.setQueryData(householdKeys.home, dailyHome);
  client.setQueryData(devicesKeys.detail(ac.id), ac);
  await render(
    <QueryClientProvider client={client}>
      <DeviceDetail id={ac.id} />
    </QueryClientProvider>,
  );

  expect(screen.getByText('5.5 kWh')).toBeOnTheScreen();
  expect(screen.getByText('Daily')).toBeOnTheScreen();
  expect(screen.queryByText('1,120 W')).toBeNull();
  expect(screen.queryByText('Power · 24 h')).toBeNull();
  expect(screen.queryByText('Runs · 24 h')).toBeNull();
  expect(screen.getByText('503k ₫')).toBeOnTheScreen();
});

it('allows a viewer to build a plan for a suggested device but hides the watch action', async () => {
  const client = createClient();
  client.setQueryData(householdKeys.home, viewerHome);
  client.setQueryData(devicesKeys.detail(ac.id), ac);
  await render(
    <QueryClientProvider client={client}>
      <DeviceDetail id={ac.id} />
    </QueryClientProvider>,
  );

  expect(screen.queryByRole('button', { name: 'Watch device' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Make a plan' }));
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/plan',
    params: { pick: 'reduce-bedroom-ac' },
  });
});

it('links an owner to watch a device and hides planning when it has no suggestion', async () => {
  const fridge = deviceDetails[2];
  const client = createClient();
  client.setQueryData(devicesKeys.detail(fridge.id), fridge);
  await render(
    <QueryClientProvider client={client}>
      <DeviceDetail id={fridge.id} />
    </QueryClientProvider>,
  );

  expect(screen.getByText('95 W')).toBeOnTheScreen();
  expect(screen.getByText('Power · 24 h')).toBeOnTheScreen();
  expect(screen.getByText('Runs · 24 h')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Make a plan' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Watch device' }));
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/alerts/new',
    params: { device: fridge.id },
  });
});
