import type { Action, ActionResult } from '@/features/copilot/actions/schemas';
import type { Settled } from '@/stores/settled-actions-store';

const KINDS = ['create_watch', 'cancel_watch', 'start_plan', 'stop_plan'];
const text = (value: unknown) => (typeof value === 'string' ? value : null);

/**
 * What the page behind the chat should show of a card that just went through: null for a refusal,
 * a cancel, a kind no page lists, or a result that names no watch or plan.
 */
export function settledFrom(action: Action, result: ActionResult): Settled | null {
  if (!KINDS.includes(action.kind)) return null;
  if (result.status !== 'succeeded' && result.status !== 'undone') return null;
  const got = { ...action.result, ...result.result };
  const params = (result.target ?? action.target)?.params ?? {};
  const ref = text(got.watch_id) ?? text(got.plan_id) ?? text(params.id) ?? text(params.watch);
  if (!ref) return null;
  return {
    id: action.id,
    kind: action.kind,
    undone: result.status === 'undone',
    ref,
    title: action.preview.title,
    detail: action.preview.after ?? null,
  };
}
