import { useQueryClient } from '@tanstack/react-query';

import {
  useActionMutations as useProposalMutations,
  useActionRunner as useProposalRunner,
} from '@/features/copilot/hooks/use-action-mutations';
import { invalidateResources } from '@/screens/wappi/invalidate-resources';

export { applyResult } from '@/features/copilot/hooks/use-action-mutations';

/**
 * Confirm, cancel and undo of one proposal with the app's cache refresh wired in. The chat card
 * and the voice screen both use it, so a watch set by either shows in Alerts at once.
 */
export function useActionMutations(homeId: string, threadId: string | null, actionId: string) {
  const client = useQueryClient();
  return useProposalMutations(homeId, threadId, actionId, (resources) =>
    invalidateResources(client, homeId, resources),
  );
}

/** Confirm and cancel by id, for the voice screen (one proposal at a time, no card hook). */
export function useActionRunner(homeId: string) {
  const client = useQueryClient();
  return useProposalRunner(homeId, (resources) => invalidateResources(client, homeId, resources));
}
