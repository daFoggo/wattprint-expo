import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { billingKeys } from '@/features/billing/queries';
import type { DeviceForecasts } from '@/features/billing/device-forecast-schemas';
import type { BillForecast, PastBill, RunningBill } from '@/features/billing/schemas';
import { home } from '@/test/fixtures/household';
import { householdKeys } from '@/features/household/queries';
import type { DailyStatsData } from '@/features/energy/schemas';
import { buildDailySeries } from '@/features/energy/days';
import { energyKeys } from '@/features/energy/queries';
import { i18n } from '@/i18n';
import { ForecastOverview } from '@/screens/money/components/forecast-overview';
import { ForecastScreen as MoneyForecast } from '@/screens/money/forecast-screen';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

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
  amountTotal: 630_292,
  tier: 4,
  tiers: [
    { index: 1, fromKwh: 0, toKwh: 50, price: 1984, kwh: 50, amount: 99_200 },
    { index: 2, fromKwh: 50, toKwh: 100, price: 2050, kwh: 50, amount: 102_500 },
    { index: 3, fromKwh: 100, toKwh: 200, price: 2380, kwh: 100, amount: 238_000 },
    { index: 4, fromKwh: 200, toKwh: 300, price: 2998, kwh: 48, amount: 143_904 },
    { index: 5, fromKwh: 300, toKwh: 400, price: 3350, kwh: 0, amount: 0 },
    { index: 6, fromKwh: 400, toKwh: null, price: 3460, kwh: 0, amount: 0 },
  ],
  todayKwh: 11.4,
  todayAmount: 36_900,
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
  change: {
    amount: 35_000,
    parts: { weather: 28_000, used: 7_000 },
  },
  accuracy: { source: 'backtest', errorPct: 4.1, cycles: 6 },
  simulated: [],
};

const pastBills: PastBill[] = [
  {
    periodStart: '2026-10-15',
    periodEnd: '2026-11-14',
    month: '2026-10',
    kwh: 390,
    cost: 1_120_000,
    coverage: 1,
    tariffStraddle: false,
  },
];

const deviceForecasts: DeviceForecasts = {
  periodEnd: '2026-12-14',
  asOf: '2026-12-02',
  devices: [
    {
      deviceId: 'dev-ac',
      name: 'Điều hoà',
      type: 'ac',
      simulated: false,
      method: 'model',
      confidence: 'high',
      errorPct: 8.5,
      backtestDays: 28,
      nextDays: [{ date: '2026-12-03', kwh: 5.2, kwhP10: 4.0, kwhP90: 6.5, amount: 18_000 }],
      kwh: 140,
      kwhP10: 120,
      kwhP90: 165,
      amount: 480_000,
      explain: {
        usualKwhDay: 4.2,
        forecastKwhDay: 5.2,
        explainable: true,
        factors: [
          {
            key: 'temperature',
            kwhDay: 1.0,
            amount: 3_400,
            now: 32,
            before: 28,
            recentTemp: null,
            usualTemp: null,
          },
        ],
        busiest: null,
      },
      advice: [
        {
          key: 'heater_setpoint',
          savedKwh: 12,
          savedAmount: 42_000,
          avoidsTier: 6,
          params: { degrees: 2.5, setpoint: 26 },
        },
      ],
    },
  ],
};

const NOW = Date.parse('2026-11-18T05:00:00Z');
const reading = (date: string, kwh: number) => ({
  ts: `${date}T00:00:00+07:00`,
  energyWh: kwh * 1000,
  minW: 0,
});

// Built by the real series builder: it fills 2026-11-17, which has no reading, with 0.
const dailyStats: DailyStatsData = {
  now: NOW,
  byDay: false,
  ...buildDailySeries(
    [
      reading('2026-10-15', 10),
      reading('2026-10-17', 20),
      reading('2026-11-15', 12),
      reading('2026-11-16', 18),
      reading('2026-11-18', 15),
    ],
    NOW,
    false,
    null,
  ),
  today: { kwh: 15, typicalKwh: 14 },
};

function renderForecast(
  seed: {
    bill?: RunningBill | null;
    forecast?: BillForecast | null;
    past?: PastBill[];
    devices?: DeviceForecasts | null;
    daily?: DailyStatsData;
  } = {},
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(billingKeys.current, 'bill' in seed ? seed.bill : runningBill);
  client.setQueryData(billingKeys.forecast, 'forecast' in seed ? seed.forecast : forecast);
  client.setQueryData(billingKeys.past, 'past' in seed ? seed.past : pastBills);
  const devices = 'devices' in seed ? seed.devices : deviceForecasts;
  client.setQueryData(
    billingKeys.deviceForecasts,
    devices
      ? { status: 'available', data: devices }
      : { status: 'unavailable', reason: 'forecast_unavailable' },
  );
  client.setQueryData(energyKeys.daily(home.id, false), 'daily' in seed ? seed.daily : dailyStats);
  return render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <MoneyForecast />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-02T05:00:00Z'));
  await i18n.changeLanguage('vi');
});

afterEach(() => jest.restoreAllMocks());

test('shows forecast range, badges, cumulative chart, device list, and calculation sheet', async () => {
  await renderForecast();

  expect(await screen.findByText('~1.220.000 ₫')).toBeOnTheScreen();
  expect(screen.getByText(/1\.120\.000\s*₫/)).toBeOnTheScreen();
  expect(screen.getByText('8/10 khả năng')).toBeOnTheScreen();
  expect(screen.getByText(/1\.330\.000\s*₫/)).toBeOnTheScreen();
  expect(screen.getByText('Chắc chắn cao')).toBeOnTheScreen();
  expect(screen.getByText('+9% so với kỳ trước')).toBeOnTheScreen();
  const chart = screen.getByTestId('cartesian-chart');
  expect(chart).toBeOnTheScreen();
  // Real cumulative kWh from dailyStats, nothing after today
  expect(chart.props.data.slice(0, 5).map((d: { y: number | null }) => d.y)).toEqual([
    12,
    30,
    30,
    45,
    null,
  ]);
  expect(
    chart.props.data.slice(0, 4).map((d: { comparison: number | null }) => d.comparison),
  ).toEqual([10, 10, 30, 30]);
  expect(screen.getByText('Điều hoà')).toBeOnTheScreen();
  expect(screen.getByText('~480k đ')).toBeOnTheScreen();

  // Open the "Cách tính" sheet and check reasons + VAT
  await fireEvent.press(screen.getByTestId('forecast-how-row'));
  expect(await screen.findByText('Thời tiết những ngày tới')).toBeOnTheScreen();
  expect(screen.getByText(/\+28\.000/)).toBeOnTheScreen();
  expect(screen.getByText('VAT (8%)')).toBeOnTheScreen();
  expect(screen.getByText('QĐ 2892/QĐ-BCT')).toBeOnTheScreen();

  // Open device forecast sheet
  await fireEvent.press(screen.getByText('Điều hoà'));
  expect(await screen.findByText('Nhiệt độ')).toBeOnTheScreen();
  expect(screen.getByText(/Hạ nhiệt độ đặt 2,5°C/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByText(/Hạ nhiệt độ đặt 2,5°C/));
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/plan/new',
    params: { add: 'dev-ac.heater_setpoint' },
  });
});

test('shows the full-days requirement without counting from the cycle start', async () => {
  const day4Now = Date.parse('2026-11-18T05:00:00Z');
  const spy = jest.spyOn(Date, 'now').mockReturnValue(day4Now);
  try {
    await renderForecast({ forecast: null, devices: null });
    expect(
      await screen.findByRole('header', { name: i18n.t('money.needSevenDays') }),
    ).toBeOnTheScreen();
  } finally {
    spy.mockRestore();
  }
});

test('labels only the endpoints when today is early in the chart', async () => {
  await renderForecast();
  expect(screen.getByTestId('cartesian-chart')).toBeOnTheScreen();
  expect(screen.getByText('15/11')).toBeOnTheScreen();
  expect(screen.getByText('14/12')).toBeOnTheScreen();
  expect(screen.queryByText(i18n.t('money.today'))).toBeNull();
});

test('hides the cumulative card while the cached readings end before the cycle', async () => {
  await renderForecast({
    daily: { ...dailyStats, days: [{ date: '2026-10-15', value: 10 }] },
  });
  expect(await screen.findByText('~1.220.000 ₫')).toBeOnTheScreen();
  expect(screen.queryByText(i18n.t('money.cumulativeTitle'))).toBeNull();
});

test('shows a sample preview with the seven-day reason when forecast is unavailable', async () => {
  await renderForecast({ forecast: null, devices: null });
  expect(
    await screen.findByRole('header', { name: i18n.t('money.needSevenDays') }),
  ).toBeOnTheScreen();
  expect(screen.getByTestId('preview-sample')).toBeOnTheScreen();
});

test('navigates back from header', async () => {
  await renderForecast();
  await fireEvent.press(screen.getByRole('button', { name: 'Quay lại' }));
  expect(router.back).toHaveBeenCalled();
});

test.each([null, forecast.next])(
  'shows final tier even if the next crossing differs or is absent',
  async (next) => {
    await i18n.changeLanguage('en');
    await render(<ForecastOverview forecast={{ ...forecast, tier: 4, next }} vsLast={null} />);
    expect(screen.getByText(/tier 4/i)).toBeOnTheScreen();
  },
);
