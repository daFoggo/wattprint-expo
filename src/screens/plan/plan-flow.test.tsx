import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { billingKeys } from '@/features/billing/queries';
import { viewerHome } from '@/features/household/fixtures';
import { householdKeys } from '@/features/household/queries';
import { planKeys } from '@/features/plan/queries';
import { i18n } from '@/i18n';
import { ApiError } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';

import { PlanHistory } from './plan-history-screen';
import { CurrentPlan } from './current-plan-screen';
import { NewPlan } from './new-plan-screen';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), dismissTo: jest.fn() } }));
jest.mock('@/components/charts/line-chart', () => ({ LineChart: () => null }));

const deviceId = 'd456fac8-48dc-4b71-ac23-dae3f7971280';
const planId = '73d82d53-b578-460e-b5e0-be66b705d8cf';
const planRead = {
  id: planId,
  start_on: '2026-12-11',
  end_on: '2026-12-30',
  status: 'active',
  created_at: '2026-12-11T00:00:00Z',
  sigma: 2,
  bias: 0,
  model_version: 'ctx-v3',
  forecast_kwh: 420,
  actions: [
    {
      device_id: deviceId,
      label: 'Check fridge',
      key: 'fridge_check',
      kwh: 8,
      amount: 16000,
      baseline: 3,
      watts: null,
    },
  ],
  days: [],
};

test('a demo viewer saves device advice and stops the same plan', async () => {
  const date = jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-11T00:00:00Z'));
  const home = { ...viewerHome, detail: 'daily' };
  const client = new QueryClient({
    defaultOptions: {
      queries: { staleTime: Infinity, retry: false, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(planKeys.current(home.id), null);
  client.setQueryData(planKeys.basis(home.id), {
    earliestStart: '2026-12-10',
    periodEnd: '2026-12-30',
    sigma: 2,
  });
  client.setQueryData(billingKeys.current, {
    periodStart: '2026-12-01',
    periodEnd: '2026-12-30',
    vatRate: 0.08,
    tiers: [{ fromKwh: 0, toKwh: null, price: 2000 }],
  });
  client.setQueryData(billingKeys.forecast, {
    kwh: 420,
    next: null,
    periodStart: '2026-12-01',
    periodEnd: '2026-12-30',
  });
  client.setQueryData(billingKeys.deviceForecasts, {
    status: 'available',
    data: {
      periodEnd: '2026-12-30',
      devices: [
        {
          deviceId,
          name: 'Fridge',
          errorPct: null,
          explain: { usualKwhDay: 3 },
          advice: [{ key: 'fridge_check', savedKwh: 8, savedAmount: 16000 }],
        },
      ],
    },
  });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <GluestackUIProvider>{children}</GluestackUIProvider>
    </QueryClientProvider>
  );
  let running = false;
  const request = jest.mocked(apiClient.request).mockImplementation(async (path, options) => {
    if (path === '/insights/plans' && options.method === 'POST') running = true;
    if (options.method === 'DELETE') {
      running = false;
      return undefined;
    }
    if (running && (path === '/insights/plans' || path === '/insights/plans/current'))
      return options.schema.parse(planRead);
    throw new Error('Unexpected request: ' + path);
  });
  await i18n.changeLanguage('en');
  try {
    await render(<NewPlan add={[`${deviceId}.fridge_check`]} />, { wrapper: Wrapper });
    await fireEvent.press(screen.getByRole('button', { name: 'Start (1/3)' }));
    await waitFor(() => expect(router.dismissTo).toHaveBeenCalledWith('/plan'));
    expect(request).toHaveBeenCalledWith(
      '/insights/plans',
      expect.objectContaining({
        method: 'POST',
        body: expect.objectContaining({
          start_on: '2026-12-11',
          actions: [expect.objectContaining({ device_id: deviceId, key: 'fridge_check', kwh: 8 })],
        }),
      }),
    );
    await render(<CurrentPlan />, { wrapper: Wrapper });
    const header = within(screen.getByTestId('detail-header'));
    expect(header.queryByRole('button', { name: 'Plan history' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Plan options' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Plan history' }));
    expect(router.push).toHaveBeenCalledWith('/plan/history');
    await fireEvent.press(screen.getByRole('button', { name: 'Plan options' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Stop plan' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Stop plan' }));
    expect(request).toHaveBeenCalledWith(
      '/insights/plans/current',
      expect.objectContaining({ method: 'DELETE' }),
    );
    expect(await screen.findByText('No plan yet')).toBeOnTheScreen();
  } finally {
    date.mockRestore();
    request.mockReset();
    client.clear();
  }
});

test('the builder asks for a tariff when the API reports it is missing', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false, gcTime: Infinity } },
  });
  const home = { ...viewerHome, detail: 'daily' };
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(planKeys.current(home.id), null);
  client.setQueryData(billingKeys.current, null);
  let finishBasis = () => {};
  const basis = new Promise<void>((resolve) => {
    finishBasis = resolve;
  });
  const request = jest.mocked(apiClient.request).mockImplementation(async (path) => {
    if (path === '/insights/plans/basis') await basis;
    throw new ApiError(404, 'This home has no tariff plan', { code: 'tariff_not_found' });
  });
  await i18n.changeLanguage('en');
  try {
    await render(
      <QueryClientProvider client={client}>
        <GluestackUIProvider>
          <NewPlan add={[]} />
        </GluestackUIProvider>
      </QueryClientProvider>,
    );
    expect(screen.queryByText('More readings are needed to make a plan')).toBeNull();
    finishBasis();
    expect(
      await screen.findByText('Set an electricity tariff before starting a plan.'),
    ).toBeOnTheScreen();
  } finally {
    request.mockReset();
    client.clear();
  }
});

test('history values measured savings at the current marginal tiers including VAT', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false, gcTime: Infinity } },
  });
  client.setQueryData(householdKeys.home, viewerHome);
  client.setQueryData(billingKeys.current, {
    vatRate: 0.08,
    tiers: [
      { fromKwh: 0, toKwh: 415, price: 2000 },
      { fromKwh: 415, toKwh: null, price: 3000 },
    ],
  });
  const request = jest.mocked(apiClient.request).mockImplementation(async (_path, options) =>
    options.schema.parse([
      {
        ...planRead,
        status: 'stopped',
        mine: true,
        stopped_at: '2026-12-12T00:00:00Z',
        days: [{ date: '2026-12-11', expected: 13, actual: 5 }],
      },
    ]),
  );
  await i18n.changeLanguage('en');
  try {
    await render(
      <QueryClientProvider client={client}>
        <GluestackUIProvider>
          <PlanHistory />
        </GluestackUIProvider>
      </QueryClientProvider>,
    );
    expect(await screen.findByText('~₫22,680 at today’s tariff')).toBeOnTheScreen();
    expect(screen.getByText('Stopped after 1 day')).toBeOnTheScreen();
  } finally {
    request.mockReset();
    client.clear();
  }
});

test('empty plan shows a sample preview and keeps the create button pressable', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false, gcTime: Infinity } },
  });
  const home = { ...viewerHome, detail: 'daily' };
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(planKeys.current(home.id), null);
  await i18n.changeLanguage('en');
  try {
    await render(
      <QueryClientProvider client={client}>
        <GluestackUIProvider>
          <CurrentPlan />
        </GluestackUIProvider>
      </QueryClientProvider>,
    );
    expect(await screen.findByRole('header', { name: i18n.t('plan.empty') })).toBeOnTheScreen();
    expect(screen.getByTestId('preview-sample')).toBeOnTheScreen();
    // No plan is not missing data: the hint points at the button, not at waiting.
    expect(screen.getByText('Make a plan to track progress like this')).toBeOnTheScreen();
    expect(screen.queryByText(i18n.t('states.previewHint'))).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: i18n.t('plan.create') }));
    expect(router.push).toHaveBeenCalledWith('/plan/new');
  } finally {
    client.clear();
  }
});

test('new plan shows a sample preview when readings are not ready yet', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false, gcTime: Infinity } },
  });
  const home = { ...viewerHome, detail: 'daily' };
  client.setQueryData(householdKeys.home, home);
  client.setQueryData(planKeys.current(home.id), null);
  client.setQueryData(planKeys.basis(home.id), null);
  client.setQueryData(billingKeys.current, null);
  client.setQueryData(billingKeys.forecast, null);
  client.setQueryData(billingKeys.deviceForecasts, {
    status: 'unavailable',
    reason: 'forecast_unavailable',
  });
  await i18n.changeLanguage('en');
  try {
    await render(
      <QueryClientProvider client={client}>
        <GluestackUIProvider>
          <NewPlan add={[]} />
        </GluestackUIProvider>
      </QueryClientProvider>,
    );
    expect(await screen.findByRole('header', { name: i18n.t('plan.noBasis') })).toBeOnTheScreen();
    expect(screen.getByTestId('preview-sample')).toBeOnTheScreen();
  } finally {
    client.clear();
  }
});
