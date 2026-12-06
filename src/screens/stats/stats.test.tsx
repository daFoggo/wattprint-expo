import { fireEvent, render, screen } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { router } from 'expo-router';
import { I18nextProvider } from 'react-i18next';

import { currentBillQuery } from '@/features/billing/queries';
import { devicesQuery } from '@/features/devices/queries';
import { peers, series, standby } from '@/features/energy/mock-data';
import { energyKeys } from '@/features/energy/queries';
import { homeQuery } from '@/features/household/queries';
import type { Home } from '@/features/household/schemas';
import { planQuery } from '@/features/plan/queries';
import { i18n } from '@/i18n';

import { Stats } from './index';
import { Peers } from './peers';
import { Rooms } from './rooms';
import { Standby } from './standby';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));
jest.mock('uniwind', () => ({
  ...jest.requireActual('uniwind'),
  useCSSVariable: () => '34 119 34',
}));
jest.mock('@/screens/app-header/header-actions', () => ({ HeaderActions: () => null }));
jest.mock('@/screens/no-home', () => ({
  NoHome: () => {
    const { Text } = jest.requireActual('react-native');
    return <Text>NoHome</Text>;
  },
}));

const home: Home = {
  id: 'home',
  name: 'Test home',
  role: 'owner',
  detail: 'hourly',
  isDemo: false,
  province: null,
  profile: { type: null, area: null, occupants: null, billingDay: 1 },
};

let client: QueryClient;

beforeEach(async () => {
  await i18n.changeLanguage('en');
  jest.clearAllMocks();
  client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false, gcTime: Infinity } },
  });
  client.setQueryData(homeQuery().queryKey, home);
  client.setQueryData(energyKeys.series('month'), series.month);
  client.setQueryData(energyKeys.peers, peers);
  client.setQueryData(energyKeys.standby, standby);
});

afterEach(() => client.clear());

function renderStats(element = <Stats />) {
  return render(
    <QueryClientProvider client={client}>
      <I18nextProvider i18n={i18n}>{element}</I18nextProvider>
    </QueryClientProvider>,
  );
}

test('switches to the week query and displays its signed comparison', async () => {
  client.setQueryData(energyKeys.series('week'), {
    ...series.week,
    previousKwh: series.week.totalKwh / 1.25,
  });
  await renderStats();

  expect(screen.getByText('5% less than last period.')).toBeOnTheScreen();
  expect(screen.getByTestId('cartesian-chart')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('tab', { name: 'Week' }));
  expect(screen.getByText('25% more than last period.')).toBeOnTheScreen();
  expect(
    client
      .getQueryCache()
      .find({ queryKey: energyKeys.series('week') })
      ?.getObserversCount(),
  ).toBe(1);
});

test('shows the usage empty state without mounting the canvas for zero readings', async () => {
  client.setQueryData(energyKeys.series('month'), {
    ...series.month,
    points: series.month.points.map((point) => ({ ...point, kwh: 0 })),
    totalKwh: 0,
  });
  await renderStats();

  expect(screen.getByText('No usage data')).toBeOnTheScreen();
  expect(screen.queryByTestId('cartesian-chart')).toBeNull();
  expect(screen.getByRole('tab', { name: 'Month' })).toBeOnTheScreen();
});

test('daily homes omit the Day range and watts', async () => {
  client.setQueryData(homeQuery().queryKey, (): Home => ({ ...home, detail: 'daily' }));
  await renderStats();

  expect(screen.getByText('Daily readings')).toBeOnTheScreen();
  expect(screen.queryByRole('tab', { name: 'Day' })).toBeNull();
  expect(screen.queryByText('42 W')).toBeNull();
});

test('renders NoHome when the household query returns null', async () => {
  client.setQueryData(homeQuery().queryKey, null);
  await renderStats();

  expect(screen.getByText('NoHome')).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: i18n.t('tabs.stats') })).toBeOnTheScreen();
  expect(screen.queryByTestId('cartesian-chart')).toBeNull();
});

test('adds device costs in the same room before displaying the room totals', async () => {
  await Promise.all([client.query(currentBillQuery()), client.query(devicesQuery())]);
  await renderStats(<Rooms />);

  expect(screen.getAllByText('Bếp')).toHaveLength(1);
  expect(screen.getByText('135k ₫')).toBeOnTheScreen();
});

test('shows the household percentile and comparison group size', async () => {
  await renderStats(<Peers />);

  expect(
    screen.getByRole('progressbar', { name: 'Household percentile' }),
  ).toHaveAccessibilityValue({
    now: 32,
  });
  expect(screen.getByText('126 households')).toBeOnTheScreen();
});

test('estimates monthly standby cost and opens the matching plan suggestion', async () => {
  await Promise.all([client.query(currentBillQuery()), client.query(planQuery())]);
  await renderStats(<Standby />);

  expect(screen.getByText('42 W')).toBeOnTheScreen();
  expect(screen.getByText('82k ₫/mo')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Reduce standby' }));
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/plan',
    params: { pick: 'reduce-standby' },
  });
});

test('says in words how the household compares with similar ones', async () => {
  await renderStats(<Peers />);

  expect(
    screen.getByRole('header', { name: '12% less than similar households.' }),
  ).toBeOnTheScreen();
});
