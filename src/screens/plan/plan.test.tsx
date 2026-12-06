import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';

import { i18n } from '@/i18n';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { householdKeys } from '@/features/household/queries';
import { plan, planHistory } from '@/features/plan/mock-data';
import { planKeys } from '@/features/plan/queries';
import type { Plan as PlanData } from '@/features/plan/schemas';

import { Plan } from './index';
import { PlanHistory } from './history';
import { PlanRecord } from './record';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() },
}));
jest.mock('uniwind', () => ({
  ...jest.requireActual('uniwind'),
  useCSSVariable: () => undefined,
}));

let client: QueryClient;

afterEach(() => client.clear());

beforeAll(async () => {
  await i18n.changeLanguage('en');
});

const [heater, ac, standby] = plan.suggestions;
const extra = { ...heater, id: 'another', label: 'Another suggestion' };
const draft: PlanData = {
  ...plan,
  status: 'none',
  running: null,
  suggestions: [...plan.suggestions, extra],
};

async function renderPlan(node: ReactNode, data = draft, role: 'owner' | 'viewer' = 'owner') {
  client = new QueryClient({
    defaultOptions: {
      queries: { staleTime: Infinity, gcTime: Infinity, retry: false },
      mutations: { gcTime: Infinity },
    },
  });
  client.setQueryData(householdKeys.home, {
    id: 'home',
    name: 'Thảo Điền',
    role,
    detail: 'hourly',
    isDemo: role === 'viewer',
    province: null,
    profile: { type: null, area: null, occupants: null, billingDay: 1 },
  });
  client.setQueryData(planKeys.current(), data);
  client.setQueryData(planKeys.history, planHistory);
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>{node}</GluestackUIProvider>
    </QueryClientProvider>,
  );
  return client;
}

test('preselects pick, limits selection to three, and frees a slot when unchecked', async () => {
  await renderPlan(<Plan pick={heater.id} />);
  const checkbox = (label: string) => screen.getByRole('checkbox', { name: label });
  expect(checkbox(heater.label)).toBeChecked();
  await fireEvent.press(checkbox(ac.label));
  await fireEvent.press(checkbox(standby.label));
  await fireEvent.press(checkbox(extra.label));
  expect(checkbox(extra.label)).not.toBeChecked();
  expect(checkbox(extra.label)).toBeDisabled();
  await fireEvent.press(checkbox(ac.label));
  await fireEvent.press(checkbox(extra.label));
  expect(checkbox(extra.label)).toBeChecked();
});

test('a demo viewer can choose a start date and start a private plan in the shared cache', async () => {
  const client = await renderPlan(<Plan pick={heater.id} />, draft, 'viewer');
  await fireEvent.press(screen.getByRole('button', { name: /Start date/ }));
  const lastDate = await screen.findByRole('button', { name: 'Dec 11' });
  expect(screen.queryByRole('button', { name: 'Dec 12' })).toBeNull();
  await fireEvent.press(lastDate);
  await fireEvent.press(screen.getByRole('button', { name: 'Start' }));
  expect(await screen.findByRole('button', { name: 'Hold to stop' })).toBeOnTheScreen();
  expect(client.getQueryData(planKeys.current())).toMatchObject({
    status: 'running',
    running: { startDate: '2026-12-11', target: 25_000, saved: 0 },
  });
});

test('stop takes a one-second hold and adds the result to history', async () => {
  const client = await renderPlan(<Plan />, plan);
  await fireEvent.press(screen.getByRole('tab', { name: 'Week 2' }));
  expect(screen.getByTestId('cartesian-chart').props.data).toEqual([
    { day: 0, saved: 15_500, target: 41_000 },
    { day: 1, saved: 18_000, target: 41_000 },
  ]);
  const stop = screen.getByRole('button', { name: 'Hold to stop' });
  const user = userEvent.setup();
  await user.press(stop);
  expect(client.getQueryData(planKeys.current())).toMatchObject({ status: 'running' });
  await user.longPress(stop, { duration: 850 });
  expect(client.getQueryData(planKeys.current())).toMatchObject({ status: 'running' });
  await user.longPress(stop, { duration: 1050 });
  await waitFor(() =>
    expect(client.getQueryData(planKeys.current())).toMatchObject({ status: 'ended' }),
  );
  expect(client.getQueryData(planKeys.history)).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: 'plan-december', saved: 18_000, mine: true }),
    ]),
  );
  expect(client.getQueryData(planKeys.record('plan-december'))).toMatchObject({
    weeks: plan.running?.weeks,
  });
});

test('history identifies demo records and opens the chosen record', async () => {
  await renderPlan(<PlanHistory />);
  expect(screen.getByText('Sample')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: /Oct 12/ }));
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/plan/[id]',
    params: { id: 'plan-october' },
  });
});

test('an unknown record offers a return to history', async () => {
  await renderPlan(<PlanRecord id="xyz" />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Back to history' }));
  expect(router.replace).toHaveBeenCalledWith('/plan/history');
});

test('a known record shows weekly savings and links to the older record', async () => {
  await renderPlan(<PlanRecord id="plan-november" />);
  expect(await screen.findByTestId('bar-0')).toBeOnTheScreen();
  expect(screen.getByTestId('bar-1')).toBeOnTheScreen();
  expect(screen.getByText(heater.label)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Newer plan' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Older plan' }));
  expect(router.replace).toHaveBeenCalledWith({
    pathname: '/plan/[id]',
    params: { id: 'plan-october' },
  });
});

test('an active plan stays open and applies a pending pick when the builder returns', async () => {
  await renderPlan(<Plan pick={ac.id} />, plan);
  expect(screen.queryByRole('checkbox')).toBeNull();
  await fireEvent(screen.getByRole('button', { name: 'Hold to stop' }), 'longPress');
  expect(await screen.findByRole('checkbox', { name: ac.label })).toBeChecked();
});
