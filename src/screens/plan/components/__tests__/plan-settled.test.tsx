import { act, render, screen } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { i18n } from '@/i18n';
import plan from '@/i18n/locales/areas/plan.en.json';
import { PlanSettled } from '@/screens/plan/components/plan-settled';
import { useSettledStore, type Settled } from '@/stores/settled-actions-store';

const entry = (patch: Partial<Settled>): Settled => ({
  id: 'a',
  kind: 'start_plan',
  undone: false,
  ref: 'p1',
  title: 'Start the plan',
  detail: 'Until 31/12',
  ...patch,
});
const show = (planId: string | null) =>
  render(
    <GluestackUIProvider>
      <PlanSettled planId={planId} />
    </GluestackUIProvider>,
  );

beforeEach(async () => {
  await i18n.changeLanguage('en');
  useSettledStore.getState().clear();
});

test('a plan Wappi started shows as starting until the page holds it', async () => {
  useSettledStore.getState().settle(entry({}));
  await show(null);
  expect(screen.getByText('Start the plan')).toBeTruthy();
  expect(screen.getByText(plan.settled.starting)).toBeTruthy();
});

test('a plan the page now runs drops the entry', async () => {
  useSettledStore.getState().settle(entry({}));
  await show('p1');
  expect(screen.queryByText(plan.settled.starting)).toBeNull();
  expect(useSettledStore.getState().items).toEqual([]);
});

test('a plan Wappi stopped shows as stopping while the page still lists it as running', async () => {
  useSettledStore.getState().settle(entry({ id: 'b', kind: 'stop_plan' }));
  await show('p1');
  expect(screen.getByText(plan.settled.stopping)).toBeTruthy();
});

test('once the page agrees the plan is gone the entry is dropped and stays dropped', async () => {
  useSettledStore.getState().settle(entry({ id: 'b', kind: 'stop_plan' }));
  const view = await show(null);
  expect(screen.queryByText(plan.settled.stopping)).toBeNull();
  expect(useSettledStore.getState().items).toEqual([]);
  await act(async () =>
    view.rerender(
      <GluestackUIProvider>
        <PlanSettled planId="p1" />
      </GluestackUIProvider>,
    ),
  );
  expect(screen.queryByText(plan.settled.stopping)).toBeNull();
});

test('an undone start shows nothing', async () => {
  useSettledStore.getState().settle(entry({ undone: true }));
  await show(null);
  expect(screen.queryByText(plan.settled.starting)).toBeNull();
});
