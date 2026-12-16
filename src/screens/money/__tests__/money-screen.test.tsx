import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { billingKeys } from '@/features/billing/queries';
import type { BillForecast, PastBill, RunningBill } from '@/features/billing/schemas';
import { home } from '@/test/fixtures/household';
import { householdKeys } from '@/features/household/queries';
import { notificationKeys } from '@/features/notifications/queries';
import { planKeys } from '@/features/plan/queries';
import type { Plan } from '@/features/plan/schemas';
import { profileKeys } from '@/features/profile/queries';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';
import { MoneyScreen as Money } from '@/screens/money/money-screen';
import { TierLadder } from '@/screens/money/components/tier-ladder';

jest.mock('@/screens/money/components/tier-ladder', () => {
  const actual = jest.requireActual('@/screens/money/components/tier-ladder');
  return { TierLadder: jest.fn(actual.TierLadder) };
});

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const tiers = [
  { index: 1, fromKwh: 0, toKwh: 50, price: 1984, kwh: 50, amount: 99_200 },
  { index: 2, fromKwh: 50, toKwh: 100, price: 2050, kwh: 50, amount: 102_500 },
  { index: 3, fromKwh: 100, toKwh: 200, price: 2380, kwh: 100, amount: 238_000 },
  { index: 4, fromKwh: 200, toKwh: 300, price: 2998, kwh: 48, amount: 143_904 },
  { index: 5, fromKwh: 300, toKwh: 400, price: 3350, kwh: 0, amount: 0 },
  { index: 6, fromKwh: 400, toKwh: null, price: 3460, kwh: 0, amount: 0 },
];

const runningBill: RunningBill = {
  periodStart: '2026-11-15',
  periodEnd: '2026-12-14',
  status: 'open',
  coverage: 1,
  tariffStraddle: false,
  vatRate: 0.08,
  tariffDoc: 'QĐ 2892/QĐ-BCT',
  kwh: 248,
  amountBeforeVat: 583_604,
  vatAmount: 46_688,
  amountTotal: 630_000,
  tier: 4,
  tiers,
  todayKwh: 12,
  todayAmount: 35_000,
};

const forecast: BillForecast = {
  periodStart: '2026-11-15',
  periodEnd: '2026-12-14',
  kwh: 420,
  amount: 1_220_000,
  tier: 6,
  next: {
    tier: 6,
    fromKwh: 400,
    pricePerKwh: 3460,
    on: '2026-12-11',
    probability: 0.8,
  },
  basisDays: 30,
  asOf: '2026-12-02',
  method: 'context',
  modelVersion: 'ctx-v1',
  kwhP10: 385,
  kwhP50: 420,
  kwhP90: 460,
  amountP10: 1_120_000,
  amountP90: 1_330_000,
  change: null,
  accuracy: null,
  simulated: [],
};

const pastBills: PastBill[] = [
  {
    periodStart: '2026-09-15',
    periodEnd: '2026-10-14',
    month: '2026-09',
    kwh: 388,
    cost: 1_120_000,
    coverage: 1,
    tariffStraddle: false,
  },
  {
    periodStart: '2026-10-15',
    periodEnd: '2026-11-14',
    month: '2026-10',
    kwh: 412,
    cost: 1_190_000,
    coverage: 1,
    tariffStraddle: false,
  },
];

type Seed = {
  bill?: RunningBill | null;
  forecast?: BillForecast | null;
  past?: PastBill[] | undefined;
  seedBill?: boolean;
  plan?: Plan;
  seedPlanAndPast?: boolean;
};

async function renderMoney(seed: Seed = {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  client.setQueryData(profileKeys.me, {
    id: 'u1',
    email: 'user@example.com',
    full_name: 'Test User',
  });
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(notificationKeys.inbox(), []);
  if (seed.seedPlanAndPast !== false) {
    client.setQueryData(planKeys.current(home.id), seed.plan ?? null);
  }
  if (seed.seedBill !== false) {
    client.setQueryData(billingKeys.current, 'bill' in seed ? seed.bill : runningBill);
  }
  client.setQueryData(billingKeys.forecast, 'forecast' in seed ? seed.forecast : forecast);
  if (seed.seedPlanAndPast !== false) {
    client.setQueryData(billingKeys.past, 'past' in seed ? seed.past : pastBills);
  }

  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <Money />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
  return client;
}

beforeEach(async () => {
  jest.clearAllMocks();
  jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-02T05:00:00Z'));
  onlineManager.setOnline(true);
  await i18n.changeLanguage('vi');
});

afterEach(() => jest.restoreAllMocks());

test('updating past bills leaves the current tier ladder alone', async () => {
  const client = await renderMoney();
  const rendered = jest.mocked(TierLadder).mock.calls.length;
  expect(rendered).toBeGreaterThan(0);

  await act(() => {
    client.setQueryData(billingKeys.past, [
      ...pastBills,
      { ...pastBills[1], periodStart: '2026-11-15' },
    ]);
  });

  expect(await screen.findByText('Kỳ 11/2026')).toBeOnTheScreen();
  expect(TierLadder).toHaveBeenCalledTimes(rendered);
});

test('does not ask again for a failed plan or history when the bill arrives', async () => {
  const request = jest
    .mocked(apiClient.request)
    .mockImplementation((path) =>
      path === '/billing/current'
        ? new Promise(() => {})
        : Promise.reject(new ApiError(503, 'down', null)),
    );
  const client = await renderMoney({ seedBill: false, seedPlanAndPast: false });
  await screen.findByText(i18n.t('money.pastBillsTitle'));
  await waitFor(() => expect(client.isFetching()).toBe(1));
  const asked = request.mock.calls.length;

  await act(() => {
    client.setQueryData(billingKeys.current, runningBill);
  });
  await screen.findByRole('header', { name: 'Đang ở bậc 4' });

  expect(request.mock.calls.length).toBe(asked);
});

test('shows current bill, tier ladder, forecast card, and latest past bill with navigation', async () => {
  await renderMoney();

  expect((await screen.findAllByText(/630\.000/)).length).toBeGreaterThan(0);
  expect(screen.getByText(/248 kWh/)).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: 'Đang ở bậc 4' })).toBeOnTheScreen();
  expect(screen.getByTestId('tier-today-4')).toBeOnTheScreen();
  expect(screen.getByText(/Còn 52 kWh tới bậc 5/)).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: '~1,22tr đ cuối kỳ · bậc 6' })).toBeOnTheScreen();
  expect(screen.getByText('Kỳ 10/2026')).toBeOnTheScreen();
  expect(screen.getByText('+6%')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Kỳ này' }));
  expect(router.push).toHaveBeenCalledWith('/money/forecast');

  await fireEvent.press(
    screen.getByRole('button', { name: i18n.t('plan.createAvoidTier', { tier: 6 }) }),
  );
  expect(router.push).toHaveBeenCalledWith('/plan/new');

  await fireEvent.press(screen.getByTestId('money-past-bills-row'));
  expect(router.push).toHaveBeenCalledWith('/money/bills');
});

test('offers a savings plan from the forecast without a next tier', async () => {
  await renderMoney({ forecast: { ...forecast, next: null } });
  await fireEvent.press(screen.getByRole('button', { name: 'Lập kế hoạch tiết kiệm' }));
  expect(router.push).toHaveBeenCalledWith('/plan/new');
});

test.each([true, false])(
  'opens the running plan without a forecast (has tariff: %s)',
  async (hasTariff) => {
    await renderMoney({
      bill: hasTariff ? runningBill : null,
      forecast: null,
      plan: {
        id: 'plan-1',
        startOn: '2026-11-15',
        endOn: '2026-12-14',
        modelVersion: 'ctx-v3',
        sigma: 2,
        forecastKwh: 420,
        actions: [],
        days: [],
        status: 'active',
      },
    });
    await fireEvent.press(screen.getByRole('button', { name: new RegExp(i18n.t('plan.running')) }));
    expect(router.push).toHaveBeenCalledWith('/plan');
  },
);

test('shows the full-days requirement without counting from the cycle start', async () => {
  const day4Now = Date.parse('2026-11-18T05:00:00Z');
  const spy = jest.spyOn(Date, 'now').mockReturnValue(day4Now);
  try {
    await renderMoney({ forecast: null });
    expect(await screen.findByText(i18n.t('money.needSevenDays'))).toBeOnTheScreen();
    expect(screen.queryByText(/~0/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Kỳ này' })).toBeNull();
  } finally {
    spy.mockRestore();
  }
});

test('shows a sample forecast preview inside the card when forecast is unavailable', async () => {
  await renderMoney({ forecast: null });
  expect(await screen.findByText(i18n.t('money.needSevenDays'))).toBeOnTheScreen();
  expect(screen.getByTestId('preview-sample')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: i18n.t('money.thisCycleEyebrow') })).toBeNull();
});

test('shows one error when the forecast and the plan both fail, and retries both', async () => {
  const request = jest.mocked(apiClient.request).mockRejectedValue(new ApiError(503, 'down', null));
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(billingKeys.current, runningBill);
  client.setQueryData(billingKeys.past, pastBills);
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <Money />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );

  const retry = await screen.findAllByRole('button', { name: i18n.t('errors.retry') });
  expect(retry).toHaveLength(1);
  request.mockClear();
  await fireEvent.press(retry[0]);
  expect(request).toHaveBeenCalledTimes(2);
});

test('retries a failed first history load from the past bills block', async () => {
  const past = pastBills[1];
  (apiClient.request as jest.Mock)
    .mockRejectedValueOnce(new ApiError(500, 'history failed', null))
    .mockResolvedValueOnce([
      {
        period_start: past.periodStart,
        period_end: past.periodEnd,
        kwh: past.kwh,
        amount: past.cost,
        coverage: past.coverage,
        tariff_straddle: past.tariffStraddle,
      },
    ]);
  await renderMoney({ past: undefined });

  const retry = await screen.findByRole('button', { name: i18n.t('errors.retry') });
  expect(screen.getByText(i18n.t('money.pastBillsTitle'))).toBeOnTheScreen();
  await fireEvent.press(retry);
  expect(await screen.findByText('Kỳ 10/2026')).toBeOnTheScreen();
});

test('shows empty state with Electricity info button when tariff is missing', async () => {
  await renderMoney({ bill: null, forecast: null, past: [] });
  expect(await screen.findByRole('header', { name: 'Chưa tính được tiền điện' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Thông tin điện' }));
  expect(router.push).toHaveBeenCalledWith('/settings/home');
});

test('shows error state with retry when current bill fails without cache', async () => {
  (apiClient.request as jest.Mock).mockRejectedValueOnce(new ApiError(500, 'boom', null));
  await renderMoney({ seedBill: false });
  expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeOnTheScreen();
});

test('shows offline state when offline without cached bill', async () => {
  onlineManager.setOnline(false);
  await renderMoney({ seedBill: false });
  expect(screen.getByText(i18n.t('states.pausedTitle'))).toBeOnTheScreen();
});

test('the bill lists only the tiers this cycle has used', async () => {
  await renderMoney();
  expect(await screen.findByTestId('tier-row-4')).toBeOnTheScreen();
  expect(screen.queryByTestId('tier-row-5')).toBeNull();
});
