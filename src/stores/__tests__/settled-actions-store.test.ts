import { useSettledStore, type Settled } from '@/stores/settled-actions-store';

const entry = (patch: Partial<Settled> = {}): Settled => ({
  id: 'a',
  kind: 'create_watch',
  undone: false,
  ref: 'w1',
  title: 'T',
  detail: null,
  ...patch,
});
const items = () => useSettledStore.getState().items;
const { settle, dismiss } = useSettledStore.getState();

beforeEach(() => useSettledStore.getState().clear());

test('settling the same action again replaces it', () => {
  settle(entry());
  settle(entry({ undone: true }));
  expect(items()).toEqual([entry({ undone: true })]);
});

test('a stopped plan removes the "starting" entry of the same plan', () => {
  settle(entry({ id: 's', kind: 'start_plan', ref: 'p1' }));
  settle(entry({ id: 'o', kind: 'start_plan', ref: 'p2' }));
  settle(entry({ id: 'x', kind: 'stop_plan', ref: 'p1' }));
  expect(items().map((i) => i.id)).toEqual(['o', 'x']);
});

test('keeps the newest ten', () => {
  for (let i = 0; i < 12; i++) settle(entry({ id: `e${i}` }));
  expect(items().map((i) => i.id)).toEqual(Array.from({ length: 10 }, (_, i) => `e${i + 2}`));
});

test('dismiss drops one entry and leaves the list alone for an unknown id', () => {
  settle(entry());
  const before = items();
  dismiss('nope');
  expect(items()).toBe(before);
  dismiss('a');
  expect(items()).toEqual([]);
});
