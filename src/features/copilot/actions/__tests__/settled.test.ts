import { ActionResultSchema, ActionSchema } from '@/features/copilot/actions/schemas';
import { settledFrom } from '@/features/copilot/actions/settled';
import { id, rawAction } from '@/test/action-fixtures';

const WATCH = '0198a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a60';
const action = (patch: Record<string, unknown> = {}) =>
  ActionSchema.parse({ ...rawAction, ...patch });
const result = (patch: Record<string, unknown> = {}) =>
  ActionResultSchema.parse({ id, status: 'succeeded', resources: [], ...patch });

test('a saved watch settles with its id, title and what it says', () => {
  expect(settledFrom(action(), result({ result: { watch_id: WATCH } }))).toEqual({
    id,
    kind: 'create_watch',
    undone: false,
    ref: WATCH,
    title: 'Set an alert',
    detail: 'Bill > 1,000,000 ₫',
  });
});

test('an undo settles as undone, found by the target when the result names no id', () => {
  const r = result({ status: 'undone', target: { key: 'alerts', params: { watch: WATCH } } });
  expect(settledFrom(action(), r)).toMatchObject({ undone: true, ref: WATCH });
});

test('a plan takes its id from the result or the plan.record target', () => {
  const start = action({ kind: 'start_plan' });
  expect(settledFrom(start, result({ result: { plan_id: WATCH } }))?.ref).toBe(WATCH);
  expect(
    settledFrom(start, result({ target: { key: 'plan.record', params: { id: WATCH } } }))?.ref,
  ).toBe(WATCH);
});

test.each([
  ['a refusal', action(), result({ status: 'failed', result: { watch_id: WATCH } })],
  ['a cancel', action(), result({ status: 'cancelled', result: { watch_id: WATCH } })],
  [
    'a kind no page lists',
    action({ kind: 'alert_feedback' }),
    result({ result: { watch_id: WATCH } }),
  ],
  ['a result naming nothing', action(), result()],
])('%s settles nothing', (_name, a, r) => {
  expect(settledFrom(a, r)).toBeNull();
});
