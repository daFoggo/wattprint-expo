import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { billingKeys } from '@/features/billing/queries';
import type { CurrentBill, Tier } from '@/features/billing/schemas';
import { dailyDevices, devices } from '@/features/devices/mock-data';
import { devicesKeys } from '@/features/devices/queries';
import { dailyHome, home, viewerHome } from '@/features/household/mock-data';
import { householdKeys } from '@/features/household/queries';
import { plan } from '@/features/plan/mock-data';
import { planQuery } from '@/features/plan/queries';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/session';
import { useMockScenarioStore, type MockScenario } from '@/stores/mock-scenario-store';

import { Now } from './index';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const tiers = [
  [0, 50, 1984],
  [50, 100, 2050],
  [100, 200, 2380],
  [200, 300, 2998],
  [300, 400, 3350],
  [400, null, 3460],
].map(([fromKwh, toKwh, price], i) => ({ index: i + 1, fromKwh, toKwh, price }) as Tier);

const bill: CurrentBill = {
  kwhToDate: 312,
  forecastKwh: 445.7,
  forecastCost: 1_330_000,
  tier: 5,
  nextTier: { index: 6, date: '2026-12-11' },
  missingData: false,
  tiers,
};

function renderNow(
  scenario: MockScenario = 'normal',
  cachedPlan?: typeof plan,
  cachedBill?: CurrentBill | null,
) {
  useMockScenarioStore.getState().setScenario(scenario);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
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
  // The bill comes from the API; `empty` is a home with no readings at all.
  // `null` leaves the bill unseeded, so the (mocked) API request runs.
  if (cachedBill !== null) {
    client.setQueryData(
      billingKeys.current,
      cachedBill ??
        (scenario === 'empty'
          ? { ...bill, kwhToDate: 0, forecastKwh: 0, forecastCost: 0, missingData: true }
          : bill),
    );
  }
  // The device list comes from the API too (`daily` homes get no on/watts from the backend).
  client.setQueryData(devicesKeys.list, scenario === 'daily' ? dailyDevices : devices);
  if (cachedPlan) client.setQueryData(planQuery().queryKey, cachedPlan);
  return render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <Now />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  await i18n.changeLanguage('vi');
});

afterEach(() => {
  onlineManager.setOnline(true);
  useMockScenarioStore.getState().setScenario('normal');
});

test('shows the compact bill forecast and live power breakdown', async () => {
  await renderNow();
  expect(await screen.findByRole('header', { name: 'Cuối kỳ ≈ 1,33tr đ.' })).toBeTruthy();
  expect(screen.getByText('Sang bậc 6 từ 11/12.')).toBeTruthy();
  expect(screen.getByTestId('tier-today-5')).toBeTruthy();
  expect(screen.getByTestId('tier-forecast-6')).toBeTruthy();
  expect(screen.getByText('1.300 W')).toBeTruthy();
  expect(screen.getByText('1.120 W')).toBeTruthy();
  expect(screen.getByText('2 thiết bị khác')).toBeTruthy();
  expect(screen.getByText('180 W')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Đang bật' }));
  expect(router.push).toHaveBeenCalledWith('/devices');
});

test('offers the highest saving suggestion and opens the plan with its id', async () => {
  await renderNow('viewer', { ...plan, suggestions: [...plan.suggestions].reverse() });
  const button = await screen.findByRole('button', { name: 'Lập kế hoạch' });
  expect(screen.getByText('Hạ bình nóng lạnh 5°C −25k đ')).toBeTruthy();
  await fireEvent.press(button);
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/money',
    params: { pick: 'reduce-water-heater' },
  });
});

test('shows the daily data label and hides live power for daily homes', async () => {
  await renderNow('daily');
  expect(await screen.findByText(/Theo ngày/)).toBeTruthy();
  expect(screen.queryByText('Đang bật')).toBeNull();
});

test('shows the placeholder state for a household without a home', async () => {
  await renderNow('noHome');
  expect(await screen.findByText(i18n.t('comingSoon.title'))).toBeTruthy();
  expect(screen.queryByText(/Cuối kỳ ≈/)).toBeNull();
});

test('hides the suggestion card when there is no plan or suggestion', async () => {
  await renderNow('normal', { status: 'none', running: null, suggestions: [] });
  expect(await screen.findByText('Sang bậc 6 từ 11/12.')).toBeTruthy();
  expect(screen.queryByText('Nên làm')).toBeNull();
});

test('shows the no-readings state when the bill has no measurements', async () => {
  await renderNow('empty');
  expect(await screen.findByRole('header', { name: 'Chưa có số đo' })).toBeTruthy();
});

test('without a forecast yet, shows the usage so far and the ladder, never a zero bill', async () => {
  // Under 7 full days the backend has no forecast (404 forecast_unavailable).
  await renderNow('normal', undefined, {
    ...bill,
    kwhToDate: 40,
    forecastKwh: 40,
    forecastCost: 0,
    tier: 1,
    nextTier: null,
    missingData: true,
  });
  expect(await screen.findByRole('header', { name: 'Đã dùng 40 kWh kỳ này.' })).toBeTruthy();
  expect(screen.getByTestId('tier-today-1')).toBeTruthy();
  expect(screen.queryByText(/≈/)).toBeNull();
  expect(screen.getByText('1.300 W')).toBeTruthy();
});

test('a failing bill request shows the error state with a retry', async () => {
  (apiClient.request as jest.Mock).mockRejectedValueOnce(new ApiError(500, 'boom', null));
  await renderNow('normal', undefined, null);
  expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeTruthy();
  expect(screen.queryByText(/Cuối kỳ ≈/)).toBeNull();
});

test('shows loading while data is pending', async () => {
  await renderNow('loading');
  expect(screen.getByRole('progressbar')).toBeTruthy();
});

test('offers a retry after failure and loads data when it succeeds', async () => {
  await renderNow('error');
  const retry = await screen.findByRole('button', { name: 'Thử lại' });
  useMockScenarioStore.getState().setScenario('normal');
  await fireEvent.press(retry);
  expect(await screen.findByText('Sang bậc 6 từ 11/12.')).toBeTruthy();
});

test('shows the offline state for a paused first fetch', async () => {
  onlineManager.setOnline(false);
  await renderNow();
  expect(screen.getByText(i18n.t('states.pausedTitle'))).toBeTruthy();
});
