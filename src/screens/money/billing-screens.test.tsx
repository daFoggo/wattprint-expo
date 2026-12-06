import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { currentBill } from '@/features/billing/mock-data';
import { currentBillQuery } from '@/features/billing/queries';
import { emptyPlan, plan } from '@/features/plan/mock-data';
import { planQuery } from '@/features/plan/queries';
import { i18n } from '@/i18n';
import { Bill } from '@/screens/bill';
import { BillHistory } from '@/screens/bill/history';
import { dailyHome, home, viewerHome } from '@/features/household/mock-data';
import { householdKeys } from '@/features/household/queries';
import { useMockScenarioStore, type MockScenario } from '@/stores/mock-scenario-store';

import { Money } from './index';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), canGoBack: jest.fn() } }));
jest.mock('@/screens/app-header/header-actions', () => ({ HeaderActions: () => null }));
jest.mock('@/screens/no-home', () => {
  const { View } = jest.requireActual('react-native');
  const { createElement } = jest.requireActual('react');
  return { NoHome: () => createElement(View, { testID: 'no-home' }) };
});

let client: QueryClient;

beforeEach(async () => {
  await i18n.changeLanguage('en');
  useMockScenarioStore.getState().setScenario('normal');
  client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, gcTime: Infinity, retry: false } },
  });
});

afterEach(() => {
  client.clear();
  useMockScenarioStore.getState().setScenario('normal');
  jest.clearAllMocks();
});

function renderScreen(Screen: typeof Money, scenario: MockScenario = 'normal') {
  useMockScenarioStore.getState().setScenario(scenario);
  // The home comes from the API; these tests pick it with the dev scenario.
  client.setQueryData(
    householdKeys.home,
    scenario === 'noHome'
      ? null
      : scenario === 'viewer'
        ? viewerHome
        : scenario === 'daily'
          ? dailyHome
          : home,
  );
  return render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <Screen />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
}

test('switches from the device breakdown to the current tariff and opens the bill', async () => {
  await renderScreen(Money);
  expect(await screen.findByLabelText('Cost by device')).toBeTruthy();
  await fireEvent.press(screen.getByRole('tab', { name: 'Tariff tiers' }));
  expect(screen.getByLabelText('Billing tier ladder')).toBeTruthy();
  expect(screen.queryByLabelText('Cost by device')).toBeNull();
  expect(screen.getByText(/Tier 5.*3,350/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Current bill' }));
  expect(router.push).toHaveBeenCalledWith('/bill');
});

test('marks only the low-confidence device in the breakdown as approximate', async () => {
  await renderScreen(Money);
  expect(await screen.findByText('≈146k')).toBeTruthy();
  expect(screen.getByText('318k')).toBeTruthy();
  expect(screen.getAllByText(/^≈/)).toHaveLength(1);
});

test('shows plan savings and target from the cache and links to the plan', async () => {
  client.setQueryData(planQuery().queryKey, {
    ...plan,
    running: { ...plan.running!, saved: 12_000, target: 35_000 },
  });
  await renderScreen(Money);
  expect(await screen.findByText('12k')).toBeTruthy();
  expect(screen.getByText(/35k ₫/)).toBeTruthy();
  expect(screen.getByText('Behind target')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Plan' }));
  expect(router.push).toHaveBeenCalledWith('/plan');
});

test('shows a link to the plan when no plan is running', async () => {
  client.setQueryData(planQuery().queryKey, emptyPlan);
  await renderScreen(Money);
  expect(await screen.findByText('No plan yet')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Plan' })).toBeTruthy();
});

test('marks the current forecast among six bars and opens history', async () => {
  await renderScreen(Money);
  expect(await screen.findByLabelText('Cost by billing period')).toBeTruthy();
  expect(screen.getAllByTestId(/^bar-/)).toHaveLength(6);
  expect(screen.getByTestId(`bar-${currentBill.periodStart}`).props.className).toContain(
    'border-dashed',
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Billing periods' }));
  expect(router.push).toHaveBeenCalledWith('/bill/history');
});

test('shows the missing-data warning alongside the tier charges and VAT', async () => {
  client.setQueryData(currentBillQuery().queryKey, { ...currentBill, missingData: true });
  await renderScreen(Bill);
  expect(await screen.findByText('Some readings are missing')).toBeTruthy();
  expect(screen.queryByText('12 kWh')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Charges by tier' }));
  expect(screen.getByText('12 kWh')).toBeTruthy();
  expect(screen.getByText('VAT (8%)')).toBeTruthy();
});

test('shows the bill forecast without a warning when all readings are present', async () => {
  await renderScreen(Bill, 'viewer');
  expect(await screen.findByLabelText('Billing tier ladder')).toBeTruthy();
  expect(screen.queryByText('Some readings are missing')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Plan to avoid the next tier' }));
  expect(router.push).toHaveBeenCalledWith('/plan');
});

test('charts and lists six completed periods', async () => {
  await renderScreen(BillHistory);
  expect(await screen.findByLabelText('Cost by billing period')).toBeTruthy();
  expect(screen.getAllByTestId(/^bar-/)).toHaveLength(6);
  expect(screen.getAllByText(/ kWh$/)).toHaveLength(6);
  expect(screen.getByText('11/2026')).toBeTruthy();
});

describe.each([
  ['Money', Money, 'No readings yet'],
  ['Bill', Bill, 'No readings yet'],
  ['History', BillHistory, 'No past bills yet'],
] as const)('%s states', (_name, Screen, emptyCopy) => {
  test('shows the empty state', async () => {
    await renderScreen(Screen, 'empty');
    expect(await screen.findByText(emptyCopy)).toBeTruthy();
  });

  test('shows a retry after a query error', async () => {
    await renderScreen(Screen, 'error');
    expect(await screen.findByRole('button', { name: i18n.t('errors.retry') })).toBeTruthy();
  });

  test('shows NoHome instead of bill data when there is no home', async () => {
    await renderScreen(Screen, 'noHome');
    expect(await screen.findByTestId('no-home')).toBeTruthy();
  });
});
