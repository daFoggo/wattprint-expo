import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  deleteConversations,
  patchConversation,
  rateMessage,
  type ConversationPatch,
} from '@/features/copilot/api';
import { copilotKeys } from '@/features/copilot/queries';
import type { Conversation, Rating } from '@/features/copilot/schemas';

export function useConversationActions(homeId: string) {
  const client = useQueryClient();
  const list = copilotKeys.conversations(homeId);
  const edit = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: ConversationPatch }) =>
      patchConversation(id, patch),
    onSuccess: (saved) => {
      client.setQueryData<Conversation[]>(list, (rows) =>
        rows?.map((row) => (row.id === saved.id ? saved : row)),
      );
    },
  });
  const remove = useMutation({
    mutationFn: (id: string | undefined) => deleteConversations(id),
    onSuccess: async (_, id) => {
      await client.cancelQueries({ queryKey: list });
      client.setQueryData<Conversation[]>(list, (rows) =>
        rows?.filter((row) => id !== undefined && row.id !== id),
      );
      await client.invalidateQueries({
        queryKey: id ? copilotKeys.thread(homeId, id) : copilotKeys.messages(homeId),
        refetchType: 'none',
      });
    },
  });
  const rate = useMutation({
    mutationFn: ({ id, value, share }: { id: string; value: Rating; share: boolean }) =>
      rateMessage(id, value, share),
  });
  return { edit, remove, rate };
}
