import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';

import type { Action, ActionOp, ActionResult } from '@/features/copilot/actions/schemas';
import { postAction } from '@/features/copilot/api';
import { copilotKeys } from '@/features/copilot/queries';
import type { Message } from '@/features/copilot/schemas';

/**
 * Confirm, cancel and undo of one proposal, for the chat card and the voice screen. All three share
 * the scope `wappi-action-<id>`, so a double tap runs one request after the other (the server answers
 * a repeat with the same result). A result updates the stored card first, then refreshes the
 * resources it names.
 */
export function useActionMutations(
  homeId: string,
  threadId: string | null,
  actionId: string,
  /** Refreshes what other features cache for the resources a result names. */
  refresh: (resources: readonly string[]) => Promise<void>,
  /** Called with each result before the cache refresh (the pages behind the chat show it at once). */
  onResult?: (result: ActionResult) => void,
) {
  const client = useQueryClient();
  const mutation = useMutation({
    scope: { id: `wappi-action-${actionId}` },
    mutationFn: (op: ActionOp) => postAction(actionId, op),
    onSuccess: (result) => {
      onResult?.(result);
      return storeResult(client, homeId, threadId, result, refresh);
    },
  });
  const { mutate } = mutation;
  return {
    confirm: () => mutate('confirm'),
    cancel: () => mutate('cancel'),
    undo: () => mutate('undo'),
    /** The request in flight: its op, while it runs. */
    pending: mutation.isPending ? mutation.variables : undefined,
    error: mutation.error,
    /** The newest result, so a card is right before the thread refetch lands. */
    result: mutation.data,
  };
}

async function storeResult(
  client: QueryClient,
  homeId: string,
  threadId: string | null,
  result: ActionResult,
  refresh: (resources: readonly string[]) => Promise<void>,
) {
  client.setQueryData<Message[]>(copilotKeys.thread(homeId, threadId), (rows) =>
    rows?.map((row) => (row.role === 'assistant' ? withResult(row, result) : row)),
  );
  await refresh(result.resources);
  // The thread holds the stored status: refetch so a reload shows the same card.
  void client.invalidateQueries({ queryKey: copilotKeys.thread(homeId, threadId) });
}

/**
 * The same requests for a caller that has no card to bind to (the voice screen: the proposal
 * arrives mid-conversation). One scope for all of them: a spoken and a tapped confirm run in turn.
 */
export function useActionRunner(
  homeId: string,
  refresh: (resources: readonly string[]) => Promise<void>,
  /** Called with each result and the card it belongs to (when the thread holds it) before the refresh. */
  onResult?: (result: ActionResult, action: Action | undefined) => void,
) {
  const client = useQueryClient();
  const { mutateAsync } = useMutation({
    scope: { id: 'wappi-action-voice' },
    mutationFn: ({ id, op }: { id: string; threadId: string | null; op: ActionOp }) =>
      postAction(id, op),
    onSuccess: (result, { threadId }) => {
      onResult?.(result, findAction(client, homeId, threadId, result.id));
      return storeResult(client, homeId, threadId, result, refresh);
    },
  });
  return {
    run: (id: string, threadId: string | null, op: ActionOp) => mutateAsync({ id, threadId, op }),
  };
}

function findAction(client: QueryClient, homeId: string, threadId: string | null, id: string) {
  return client
    .getQueryData<Message[]>(copilotKeys.thread(homeId, threadId))
    ?.flatMap((row) => (row.role === 'assistant' ? (row.actions ?? []) : []))
    .find((action) => action.id === id);
}

/** An action with the newest state the server reported for it. */
export function applyResult(action: Action, result: ActionResult): Action {
  return {
    ...action,
    status: result.status,
    result: result.result ?? action.result,
    undo: result.undo ?? null,
    target: result.target ?? action.target,
    error: result.error ?? null,
  };
}

function withResult(row: Extract<Message, { role: 'assistant' }>, result: ActionResult) {
  if (!row.actions?.some((action) => action.id === result.id)) return row;
  const actions = row.actions.map((action) =>
    action.id === result.id ? applyResult(action, result) : action,
  );
  const offer = result.follow_up;
  // The proposal a result offers (a budget after a plan starts) is a card of its own, added once.
  return {
    ...row,
    actions:
      offer && !actions.some((action) => action.id === offer.id) ? [...actions, offer] : actions,
  };
}
