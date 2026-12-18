import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { type ComponentProps } from 'react';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { alertsKeys } from '@/features/alerts/queries';
import type { Alert } from '@/features/alerts/schemas';
import { billingKeys } from '@/features/billing/queries';
import type { RunningBill } from '@/features/billing/schemas';
import { dailyDevices, devices } from '@/test/fixtures/devices';
import { devicesKeys } from '@/features/devices/queries';
import {
  activityQuery,
  awayPeriodsQuery,
  overviewQuery,
  todayUsualQuery,
} from '@/features/energy/queries';
import { dailyHome, home, viewerHome } from '@/test/fixtures/household';
import { householdKeys } from '@/features/household/queries';
import { planQuery } from '@/features/plan/queries';
import type { Plan } from '@/features/plan/schemas';
import { profileKeys } from '@/features/profile/queries';
import { weatherQuery } from '@/features/weather/queries';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { vnDayKey } from '@/lib/format';
import { vnMidnight } from '@/lib/time';
import { apiClient } from '@/lib/auth/session';
import type { DeviceMix } from '@/screens/now/components/device-mix';
import { NowScreen } from '@/screens/now/now-screen';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));

const mockMixRender = jest.fn();
jest.mock('@/screens/now/components/device-mix', () => {
  const actual = jest.requireActual<typeof import('@/screens/now/components/device-mix')>(
    '@/screens/now/components/device-mix',
  );
  return {
    ...actual,
    DeviceMix: (props: ComponentProps<typeof DeviceMix>) => {
      mockMixRender();
      return jest
        .requireActual<typeof import('react')>('react')
        .createElement(actual.DeviceMix, props);
    },
  };
});

const bill: RunningBill = {
  periodStart: '2020-11-15',
  periodEnd: '2030-12-14',
  status: 'open',
  coverage: 1,
  tariffStraddle: false,
  vatRate: 0.08,
  tariffDoc: null,
  kwh: 312,
  amountBeforeVat: 750_000,
  vatAmount: 60_000,
  amountTotal: 810_000,
  tier: 5,
  todayKwh: 12,
  todayAmount: 35_000,
  tiers: [
    { index: 1, fromKwh: 0, toKwh: 295, price: 2000, kwh: 295, amount: 590_000 },
    { index: 2, fromKwh: 295, toKwh: null, price: 3000, kwh: 17, amount: 51_000 },
  ],
};

const latest: Alert = {
  id: 'alert-1',
  kind: 'usage_anomaly',
  status: 'open',
  severity: 'warning',
  payload: { excess_kwh: 3, excess_vnd: 5000 },
  ts: 1796936400000,
  feedback: null,
  device: null,
};

async function mount({
  selected = home,
  empty = false,
  missing = false,
  noHome = false,
  live = false,
  currentBill = bill,
  share,
  recent = [latest],
  plan,
  forecast,
  cold = false,
  weatherUnset = false,
  usualReading = { actual: 11.2, expected: 10 },
  seededAt,
  away = [],
}: {
  selected?: typeof home;
  empty?: boolean;
  missing?: boolean;
  noHome?: boolean;
  live?: boolean;
  currentBill?: RunningBill | null;
  share?: typeof devices;
  recent?: Alert[];
  plan?: Plan | null;
  forecast?: { amount: number; tier: number; next: { tier: number } | null } | null;
  cold?: boolean;
  weatherUnset?: boolean;
  usualReading?: { actual: number; expected: number };
  /** When the bill and device rows were cached; another Vietnam day means they are yesterday's. */
  seededAt?: number;
  away?: { start: number; end: number; kind: 'away'; confidence: number }[] | null;
} = {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  client.setQueryData(profileKeys.me, {
    id: 'u1',
    email: 'user@example.com',
    full_name: 'Test User',
  });
  const daily = selected.detail === 'daily';
  if (away) client.setQueryData(awayPeriodsQuery(selected.id, daily).queryKey, away);
  client.setQueryData(householdKeys.home, noHome ? null : selected);
  if (!missing)
    client.setQueryData(
      billingKeys.current,
      empty ? { ...bill, todayKwh: 0, kwh: 0 } : currentBill,
      { updatedAt: seededAt },
    );
  if (!missing && !live) {
    client.setQueryData(overviewQuery(selected.id, daily).queryKey, {
      watts: empty || daily ? null : 1240,
      todayKwh: empty ? null : 12,
    });
    client.setQueryData(todayUsualQuery(selected.id).queryKey, () => (empty ? null : usualReading));
  }
  client.setQueryData(
    devicesKeys.list,
    share ?? (empty || missing ? [] : daily ? dailyDevices : devices),
    { updatedAt: seededAt },
  );
  if (plan !== undefined) client.setQueryData(planQuery(selected.id).queryKey, plan);
  if (forecast !== undefined) client.setQueryData(billingKeys.forecast, forecast);
  client.setQueryData(alertsKeys.recent(selected.id, daily), {
    count: recent.length,
    recent,
  });
  client.setQueryData(
    activityQuery(selected.id).queryKey,
    Array.from({ length: 6 }, (_, i) => ({
      start: 1796936400000 + i * 60_000,
      end: null,
      at: 1796936400000 + i * 60_000,
      device: devices[0].id,
      name: `Run ${i + 1}`,
      kwh: 0.1,
    })),
  );
  client.setQueryData(weatherQuery(selected.id, 'en', selected.province).queryKey, () =>
    weatherUnset
      ? 'unset'
      : {
          observedAt: 1796936400000,
          temperature: cold ? 0.2 : 28,
          source: cold ? ('era5' as const) : ('openweather' as const),
          province: cold ? 'Loughborough' : 'Hanoi',
          feelsLike: -3.5,
          humidity: 94,
          windSpeed: 2.73,
          description: 'Sunny',
          sky: '01d',
          next: [
            { at: 1796947200000, temperature: cold ? -0.04 : 27, rainChance: 0.2 },
            { at: 1796950800000, temperature: 26, rainChance: 0.7 },
            { at: 1796954400000, temperature: 26, rainChance: 0.4 },
            { at: 1796936400000 + 18 * 3_600_000, temperature: -2, rainChance: 0.9 },
          ],
        },
  );
  const view = await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <NowScreen />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
  return { ...view, client };
}

beforeEach(async () => {
  jest.clearAllMocks();
  await i18n.changeLanguage('en');
});

afterEach(() => onlineManager.setOnline(true));

test('shows today’s cost, usual level and linked device shares', async () => {
  await mount();
  expect(screen.getByRole('header', { name: /Today’s use/ })).toHaveTextContent(/35,000/);
  expect(screen.getByText(/^\+12% vs usual/)).toBeTruthy();
  expect(screen.getByRole('button', { name: new RegExp(`${devices[0].name}, `) })).toBeTruthy();
});

test('opens weather and sends the full 24 hours to its own screen', async () => {
  await mount();
  expect(screen.queryByText('Run 6')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'See all 24 hours (6)' }));
  expect(router.push).toHaveBeenCalledWith('/activity');
  await fireEvent.press(screen.getByRole('button', { name: '28°C · Sunny' }));
  expect(await screen.findByText('20% rain')).toBeTruthy();
  // The summary names the wettest slot, not the first or the last.
  expect(screen.getByText(/^90% rain at /)).toBeTruthy();
});

test('offers the owner a way to set the province', async () => {
  await mount({ weatherUnset: true });
  await fireEvent.press(screen.getByRole('button', { name: 'Set province for weather' }));
  expect(router.push).toHaveBeenCalledWith('/settings/home');
});

test('does not offer a viewer the province shortcut', async () => {
  await mount({ selected: viewerHome, weatherUnset: true });
  expect(screen.queryByRole('button', { name: 'Set province for weather' })).toBeNull();
});

test.each([
  ['most of today', 0, true],
  ['a small part of today', 0.9, false],
])(
  'away for %s decides whether the usual chip gives way to the away note',
  async (_, from, gone) => {
    const now = Date.now();
    const midnight = vnMidnight(vnDayKey(now));
    const start = midnight + (now - midnight) * from;
    await mount({ away: [{ start, end: now, kind: 'away', confidence: 1 }] });
    expect(screen.queryByText('Away') !== null).toBe(gone);
    expect(screen.queryByText(/vs usual/) === null).toBe(gone);
  },
);

test('holds the usual chip back until the away periods are read', async () => {
  const request = jest.mocked(apiClient.request).mockReturnValue(new Promise(() => {}));
  try {
    await mount({ away: null });
    expect(screen.getByRole('header', { name: /Today’s use/ })).toBeOnTheScreen();
    expect(screen.queryByText(/vs usual/)).toBeNull();
  } finally {
    request.mockReset();
  }
});

test('small model deltas read as usual', async () => {
  await mount({ usualReading: { actual: 9.6, expected: 10 } });
  expect(screen.getByText('As usual')).toBeOnTheScreen();
});

test('shows the ERA5 reading at its original precision near freezing', async () => {
  await mount({ cold: true });
  await fireEvent.press(screen.getByRole('button', { name: '0.2°C · Sunny' }));
  expect(await screen.findByText(/Loughborough.*ERA5/)).toBeOnTheScreen();
  expect(screen.getByText('0°C')).toBeOnTheScreen();
  expect(screen.queryByText('-0°C')).toBeNull();
});

test('daily hides live data while keeping today’s server-priced total and share', async () => {
  await mount({ selected: dailyHome });
  expect(screen.getByRole('header', { name: 'Today’s use ~₫35,000' })).toBeOnTheScreen();
  expect(screen.queryByText('1,240 W')).toBeNull();
  expect(screen.queryByText('Run 1')).toBeNull();
  expect(apiClient.request).not.toHaveBeenCalledWith('/energy/activity', expect.anything());
});

test('daily shows today’s overview kWh when there is no tariff', async () => {
  await mount({ selected: dailyHome, currentBill: null });
  expect(screen.getByRole('header', { name: 'Today’s use 12 kWh' })).toBeOnTheScreen();
});

test('uses the bill’s current tier to distinguish a warning from a crossed tier', async () => {
  const forecastAlert: Alert = { ...latest, kind: 'tier_near', payload: { tier_no: 3, days: 0 } };
  await mount({ currentBill: { ...bill, tier: 2 }, recent: [forecastAlert] });
  expect(
    screen.getByRole('button', {
      name: i18n.t('alerts.copy.tier_near.titleToday', { tier_no: 3 }),
    }),
  ).toBeOnTheScreen();
  expect(
    screen.queryByRole('button', {
      name: i18n.t('alerts.copy.tier_near.titleReached', { tier_no: 3 }),
    }),
  ).toBeNull();
});

test('shows only the latest alert, as one banner into the alerts', async () => {
  await mount({
    selected: viewerHome,
    recent: [
      latest,
      {
        ...latest,
        id: 'alert-2',
        ts: latest.ts - 1000,
        kind: 'standby_high',
        payload: { recent_w: 120 },
      },
    ],
  });
  // The banner is one line: the detail and the feedback live in the inbox it opens.
  await fireEvent.press(screen.getByRole('button', { name: /more than usual/ }));
  expect(router.push).toHaveBeenCalledWith('/alerts');
  expect(screen.queryByText('Night-time standby up to 120 W')).toBeNull();
  expect(screen.queryByText(i18n.t('alerts.feedback.useful'))).toBeNull();
});

test('shows today’s kWh when the usual-usage endpoint returns 503', async () => {
  const request = jest.mocked(apiClient.request).mockImplementation(async (path, options) => {
    if (path.startsWith('/expected')) throw new ApiError(503, 'Model unavailable', null);
    if (path === '/energy/overview')
      return options.schema.parse({
        live: { ts: '2026-12-11T00:00:00Z', watts: 1240 },
        today: { kwh: 12 },
      });
    throw new Error('Unexpected request: ' + path);
  });
  try {
    await mount({ live: true, currentBill: null });
    expect(await screen.findByRole('header', { name: 'Today’s use 12 kWh' })).toBeOnTheScreen();
    expect(screen.queryByText('1,240 W')).toBeNull();
    expect(screen.queryByText(/vs usual/)).toBeNull();
    expect(screen.queryByText('Model unavailable')).toBeNull();
  } finally {
    request.mockReset();
  }
});

// Nothing has run today, so the week stands in: 8, 7, … 1 kWh for the eight mock devices.
const weekly = devices.map((device, i) => ({ ...device, todayKwh: 0, weekKwh: 8 - i }));

test('falls back to the week and keeps the five biggest devices plus the rest', async () => {
  await mount({ share: weekly });
  expect(screen.getByText('Last 7 days')).toBeTruthy();
  expect(screen.getByRole('button', { name: `${devices[0].name}, 22%, 8 kWh` })).toBeTruthy();
  expect(screen.getByLabelText('Everything else, 17%, 6 kWh')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Everything else, 17%, 6 kWh' })).toBeNull();
});

test('a device row opens the device', async () => {
  await mount({ share: weekly });
  await fireEvent.press(screen.getByRole('button', { name: `${devices[0].name}, 22%, 8 kWh` }));
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/devices/[id]',
    params: { id: devices[0].id },
  });
});

test('renders the devices while the overview is still pending', async () => {
  const request = jest.mocked(apiClient.request).mockReturnValue(new Promise(() => {}));
  try {
    await mount({ live: true, currentBill: null });
    expect(
      screen.getByRole('button', { name: new RegExp(`${devices[0].name}, `) }),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'No readings today' })).toBeNull();
    expect(screen.getAllByRole('progressbar', { name: 'Loading' }).length).toBeGreaterThan(0);
  } finally {
    request.mockReset();
  }
});

test('keeps alerts accessible when there are no readings', async () => {
  await mount({ empty: true });
  expect(screen.getByRole('header', { name: 'No readings today' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: /more than usual/ }));
  expect(router.push).toHaveBeenCalledWith('/alerts');
});

test('shows the offline state for a paused first fetch', async () => {
  onlineManager.setOnline(false);
  await mount({ missing: true });
  expect(screen.getByText(i18n.t('states.pausedTitle'))).toBeTruthy();
});

test('shows a retry on failure without cached measurements', async () => {
  jest.mocked(apiClient.request).mockRejectedValue(new ApiError(500, 'boom', null));
  await mount({ missing: true });
  expect(await screen.findByRole('button', { name: i18n.t('errors.retry') })).toBeTruthy();
  jest.mocked(apiClient.request).mockReset();
});

const runningPlan: Plan = {
  id: 'plan-1',
  startOn: '2026-12-01',
  endOn: '2026-12-31',
  modelVersion: 'ctx-v3',
  sigma: 2,
  forecastKwh: 300,
  actions: [
    {
      deviceId: null,
      key: 'kettle_fill',
      label: 'Boil only what you need',
      kwh: 30,
      amount: 90_000,
      baseline: null,
      watts: null,
    },
  ],
  days: [
    { date: '2026-12-01', expected: 10, actual: 7, devices: {}, away: false },
    { date: '2026-12-02', expected: 10, actual: 7, devices: {}, away: false },
  ],
  status: 'active',
};

test('without a tariff a running plan shows kWh progress and opens the plan', async () => {
  await mount({ plan: runningPlan, currentBill: null });
  expect(screen.getByRole('header', { name: 'Savings plan' })).toBeTruthy();
  expect(screen.getByText('Saved 6 of 30 kWh')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Savings plan' }));
  expect(router.push).toHaveBeenCalledWith('/plan');
});

test('the Now plan prices savings at the same tiers and VAT as the plan screen', async () => {
  await mount({ plan: runningPlan });
  expect(screen.getByText('₫18,360 of ₫70,200 saved')).toBeOnTheScreen();
  expect(screen.getByRole('progressbar').props['aria-valuenow']).toBe(26);
});

test('with no plan, Now says what is coming before offering one', async () => {
  await mount({ plan: null, forecast: { amount: 355_000, tier: 2, next: { tier: 2 } } });
  expect(screen.getByText(/355.*by period end · tier 2/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: /Make a plan to avoid tier 2/ }));
  expect(router.push).toHaveBeenCalledWith('/plan/new');
});

test('with no plan and no forecast, Now offers nothing', async () => {
  await mount({ plan: null, forecast: null });
  expect(screen.queryByText(/Make a .*plan|savings plan/i)).toBeNull();
});

test('an expected model 4xx leaves the energy headline visible', async () => {
  const request = jest.mocked(apiClient.request).mockImplementation(async (path, options) => {
    if (path.startsWith('/expected')) throw new ApiError(403, 'Model restricted', null);
    if (path === '/energy/overview')
      return options.schema.parse({ live: null, today: { kwh: 12 } });
    return null;
  });
  try {
    await mount({ live: true, currentBill: null });
    expect(await screen.findByRole('header', { name: 'Today’s use 12 kWh' })).toBeOnTheScreen();
    expect(screen.queryByText('Model restricted')).toBeNull();
  } finally {
    request.mockReset();
  }
});

test('a failed plan request leaves no plan card and no error on Now', async () => {
  const request = jest.mocked(apiClient.request).mockImplementation(async (path) => {
    if (path === '/insights/plans/current') throw new ApiError(500, 'Server error', null);
    return null;
  });
  try {
    await mount();
    await waitFor(() =>
      expect(request.mock.calls.map(([path]) => path)).toContain('/insights/plans/current'),
    );
    await waitFor(() => expect(screen.queryByText('Server error')).toBeNull());
    expect(screen.queryByRole('header', { name: 'Savings plan' })).toBeNull();
    expect(screen.queryByRole('button', { name: i18n.t('errors.retry') })).toBeNull();
  } finally {
    request.mockReset();
  }
});

test('a bill cached yesterday does not price today', async () => {
  await mount({ seededAt: Date.now() - 86_400_000 });
  expect(screen.getByRole('header', { name: /Today’s use/ })).not.toHaveTextContent(/35,000/);
  expect(screen.getByRole('header', { name: /Today’s use/ })).toHaveTextContent(/12 kWh/);
  // Yesterday's device rows are not today's shares either.
  expect(screen.queryByText('By device')).toBeNull();
});

test('crossing midnight in Vietnam refetches the bill and the devices', async () => {
  jest.useFakeTimers({ now: Date.parse('2026-12-12T23:59:58+07:00') });
  const invalidate = jest.spyOn(QueryClient.prototype, 'invalidateQueries');
  try {
    await mount();
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: billingKeys.current });
    await act(() => jest.advanceTimersByTimeAsync(3_000));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: billingKeys.current });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: devicesKeys.list });
  } finally {
    invalidate.mockRestore();
    jest.useRealTimers();
  }
});

test('showing late weather leaves the device mix untouched', async () => {
  const { client } = await mount({ plan: null });
  const key = weatherQuery(home.id, 'en', home.province).queryKey;
  mockMixRender.mockClear();

  await act(() => {
    client.setQueryData(key, 'unset');
  });
  expect(
    await screen.findByRole('button', { name: i18n.t('now.setWeatherProvince') }),
  ).toBeOnTheScreen();
  expect(mockMixRender).not.toHaveBeenCalled();
});
