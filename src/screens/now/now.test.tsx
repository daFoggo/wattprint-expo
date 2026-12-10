import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { alertsKeys } from '@/features/alerts/queries';
import type { Alert } from '@/features/alerts/schemas';
import { billingKeys } from '@/features/billing/queries';
import type { RunningBill } from '@/features/billing/schemas';
import { dailyDevices, devices } from '@/features/devices/mock-data';
import { devicesKeys } from '@/features/devices/queries';
import {
  activityQuery,
  overviewQuery,
  usualDeltaQuery,
  yesterdayQuery,
} from '@/features/energy/queries';
import { dailyHome, home, viewerHome } from '@/features/household/mock-data';
import { householdKeys } from '@/features/household/queries';
import { profileKeys } from '@/features/profile/queries';
import { weatherQuery } from '@/features/weather/queries';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/session';

import { Now } from './index';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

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

function mount({
  selected = home,
  empty = false,
  missing = false,
  noHome = false,
  live = false,
  currentBill = bill,
  share,
  recent = [latest],
}: {
  selected?: typeof home;
  empty?: boolean;
  missing?: boolean;
  noHome?: boolean;
  live?: boolean;
  currentBill?: RunningBill | null;
  share?: typeof devices;
  recent?: Alert[];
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
  client.setQueryData(householdKeys.home, noHome ? null : selected);
  if (!missing)
    client.setQueryData(
      billingKeys.current,
      empty ? { ...bill, todayKwh: 0, kwh: 0 } : currentBill,
    );
  if (!missing && !live) {
    client.setQueryData(overviewQuery(selected.id).queryKey, {
      watts: empty ? null : 1240,
      todayKwh: empty ? null : 12,
    });
    client.setQueryData(usualDeltaQuery(selected.id).queryKey, empty ? null : 0.12);
  }
  client.setQueryData(yesterdayQuery(selected.id).queryKey, 8.2, {
    updatedAt: Date.parse('2026-12-11T00:00:00Z'),
  });
  client.setQueryData(
    devicesKeys.list,
    share ?? (empty || missing ? [] : daily ? dailyDevices : devices),
  );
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
  client.setQueryData(weatherQuery(selected.id, 'en').queryKey, () => ({
    observedAt: 1796936400000,
    temperature: 28,
    description: 'Sunny',
    next: [{ at: 1796947200000, temperature: 27, rainChance: 0.2 }],
  }));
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
  await i18n.changeLanguage('en');
});

afterEach(() => onlineManager.setOnline(true));

test('shows today’s cost, usual level, real meter power and linked device shares', async () => {
  await mount();
  expect(screen.getByRole('header', { name: /Today’s use/ })).toHaveTextContent(/35,000/);
  expect(screen.getByText('+12% vs usual')).toBeTruthy();
  expect(screen.getByText('1,240 W')).toBeTruthy();
  expect(screen.getByText('Device share')).toBeTruthy();
  expect(screen.getByText('1 to review')).toBeTruthy();
  await fireEvent.press(screen.getAllByRole('button', { name: devices[0].name })[0]);
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/devices/[id]',
    params: { id: devices[0].id },
  });
});

test('opens weather and expands the initially five-row activity list', async () => {
  await mount();
  expect(screen.queryByText('Run 6')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Show all day' }));
  expect(screen.getByText('Run 6')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: '28° · Sunny' }));
  expect(await screen.findByText('20% rain')).toBeTruthy();
});

test('daily hides live data while keeping the yesterday total and share', async () => {
  await mount({ selected: dailyHome });
  expect(screen.getByRole('header', { name: 'Yesterday’s use ~₫23,112' })).toBeOnTheScreen();
  expect(screen.getByText('Device share')).toBeTruthy();
  expect(screen.queryByText('1,240 W')).toBeNull();
  expect(screen.queryByText('Run 1')).toBeNull();
  expect(screen.queryByText('Running')).toBeNull();
  expect(apiClient.request).not.toHaveBeenCalledWith('/energy/activity', expect.anything());
});

test('daily shows yesterday’s kWh at the start of a new billing cycle', async () => {
  await mount({ selected: dailyHome, currentBill: { ...bill, periodStart: '2026-12-11' } });
  expect(screen.getByRole('header', { name: 'Yesterday’s use 8.2 kWh' })).toBeOnTheScreen();
});

test('shows only the latest alert banner and keeps the count linked to the inbox', async () => {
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
  expect(screen.getByText(/Today your home used 3 kWh more than usual/)).toBeOnTheScreen();
  expect(screen.queryByText('Night-time standby up to 120 W')).toBeNull();
  expect(screen.queryByText(i18n.t('alerts.feedback.useful'))).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Alerts, 2 to review' }));
  expect(router.push).toHaveBeenCalledWith('/alerts');
});

test('keeps plan navigation off Now', async () => {
  const previous = jest.mocked(apiClient.request).mockResolvedValue(null);
  try {
    await mount();
    expect(previous.mock.calls.map(([path]) => path)).not.toContain('/insights/plans/current');
    expect(screen.queryByRole('button', { name: 'Make a plan' })).toBeNull();
  } finally {
    previous.mockReset();
  }
});

test('shows watts and today’s kWh when the usual-usage endpoint returns 503', async () => {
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
    expect(screen.getByText('1,240 W')).toBeOnTheScreen();
    expect(screen.queryByText(/vs usual/)).toBeNull();
    expect(screen.queryByText('Model unavailable')).toBeNull();
  } finally {
    request.mockReset();
  }
});

test.each([
  [0.1, true],
  [0.01, false],
])(
  'keeps the unmatched device distinct from an overflow of %s kWh per device',
  async (todayKwh, visible) => {
    const [first, second, third, ...remaining] = devices;
    await mount({
      share: [
        { ...first, name: 'Other' },
        second,
        third,
        ...remaining.slice(0, 2).map((device) => ({ ...device, todayKwh })),
      ],
    });
    expect(screen.getAllByRole('button', { name: 'Other' })).toHaveLength(2);
    const overflow = screen.queryAllByRole('button', { name: '2 other devices' });
    expect(overflow).toHaveLength(visible ? 2 : 0);
    expect(screen.queryByText('0 kWh')).toBeNull();
  },
);

test('keeps alerts accessible when there are no readings', async () => {
  await mount({ empty: true });
  expect(screen.getByRole('header', { name: 'No readings today' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: /Alerts, 1 to review/ }));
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
