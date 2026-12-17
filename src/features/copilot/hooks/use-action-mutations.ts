import { useMutation, useQueryClient } from '@tanstack/react-query';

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
) {
  const client = useQueryClient();
  const mutation = useMutation({
    scope: { id: `wappi-action-${actionId}` },
    mutationFn: (op: ActionOp) => postAction(actionId, op),
    onSuccess: async (result) => {
      client.setQueryData<Message[]>(copilotKeys.thread(homeId, threadId), (rows) =>
        rows?.map((row) => (row.role === 'assistant' ? withResult(row, result) : row)),
      );
      await refresh(result.resources);
      // The thread holds the stored status: refetch so a reload shows the same card.
      void client.invalidateQueries({ queryKey: copilotKeys.thread(homeId, threadId) });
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
  return {
    ...row,
    actions: row.actions.map((action) =>
      action.id === result.id ? applyResult(action, result) : action,
    ),
  };
}
