import { act, render, screen } from '@testing-library/react-native';
import type { ComponentProps } from 'react';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { toWatch, watchReadSchema } from '@/features/alerts/schemas';
import { i18n } from '@/i18n';
import alerts from '@/i18n/locales/areas/alerts.en.json';
import { WatchList } from '@/screens/alerts/components/watch-list';
import { useSettledStore, type Settled } from '@/stores/settled-actions-store';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const W1 = '0198a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a01';
const W2 = '0198a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a02';
const watch = (id: string, label: string) =>
  toWatch(
    watchReadSchema.parse({
      id,
      label,
      metric: 'bill_vnd',
      device_id: null,
      op: 'gt',
      threshold: '1000000',
      unit: 'vnd',
      status: 'active',
      repeat: false,
      last_value: null,
      last_checked_at: null,
      fired_at: null,
      ends_at: '2026-12-31T00:00:00+07:00',
    }),
  );
const entry = (patch: Partial<Settled>): Settled => ({
  id: 'a',
  kind: 'create_watch',
  undone: false,
  ref: W2,
  title: 'Saved by Wappi',
  detail: 'Bill > 1,000,000',
  ...patch,
});

const show = (props: Partial<ComponentProps<typeof WatchList>> = {}) => {
  const all = props.visibleWatches ?? [watch(W1, 'Existing')];
  return render(
    <GluestackUIProvider>
      <WatchList
        refreshControl={<></>}
        cachedBanner={null}
        visibleWatches={all}
        listedIds={all.map((w) => w.id)}
        setWatchId={jest.fn()}
        addButton={null}
        canWrite
        price={null}
        {...props}
      />
    </GluestackUIProvider>,
  );
};

beforeEach(async () => {
  await i18n.changeLanguage('en');
  useSettledStore.getState().clear();
});

test('an alert Wappi just saved shows at once, marked as saving, before the list has it', async () => {
  useSettledStore.getState().settle(entry({}));
  await show();
  expect(screen.getByText('Saved by Wappi')).toBeTruthy();
  expect(screen.getByText(alerts.watch.settling)).toBeTruthy();
  expect(screen.getByText('Existing')).toBeTruthy();
});

test('an alert the list now shows drops its entry and appears once', async () => {
  useSettledStore.getState().settle(entry({}));
  const both = [watch(W1, 'Existing'), watch(W2, 'Saved by Wappi')];
  await show({ visibleWatches: both });
  expect(screen.getAllByText('Saved by Wappi')).toHaveLength(1);
  expect(screen.queryByText(alerts.watch.settling)).toBeNull();
  expect(useSettledStore.getState().items).toEqual([]);
});

test('an alert Wappi cancelled or undid leaves the list at once', async () => {
  useSettledStore.getState().settle(entry({ id: 'c', kind: 'cancel_watch', ref: W1 }));
  await show();
  expect(screen.queryByText('Existing')).toBeNull();
});

test('a settled entry arriving later is shown without a reload', async () => {
  await show();
  await act(async () => useSettledStore.getState().settle(entry({})));
  expect(screen.getByText('Saved by Wappi')).toBeTruthy();
});

test('only a pending alert still replaces the empty state', async () => {
  useSettledStore.getState().settle(entry({}));
  await show({ visibleWatches: [], listedIds: [] });
  expect(screen.queryByText(alerts.emptyWatches)).toBeNull();
  expect(screen.getByText('Saved by Wappi')).toBeTruthy();
});

test('an entry that hides a watch is dropped once the list no longer shows it', async () => {
  useSettledStore.getState().settle(entry({ id: 'c', kind: 'cancel_watch', ref: W1 }));
  const view = await show();
  expect(useSettledStore.getState().items).toHaveLength(1);
  const element = (watches: ReturnType<typeof watch>[]) => (
    <GluestackUIProvider>
      <WatchList
        refreshControl={<></>}
        cachedBanner={null}
        visibleWatches={watches}
        listedIds={watches.map((w) => w.id)}
        setWatchId={jest.fn()}
        addButton={null}
        canWrite
        price={null}
      />
    </GluestackUIProvider>
  );
  await act(async () => view.rerender(element([])));
  expect(useSettledStore.getState().items).toEqual([]);
  // A later alert with the same id (never happens for a cancelled one) would not stay hidden.
  await act(async () => view.rerender(element([watch(W1, 'Existing')])));
  expect(screen.getByText('Existing')).toBeTruthy();
});
