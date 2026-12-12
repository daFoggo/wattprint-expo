import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import {
  deleteConversations,
  patchConversation,
  rateMessage,
  type ConversationPatch,
} from '@/features/copilot/api';
import { copilotKeys } from '@/features/copilot/queries';
import type { Conversation, Rating } from '@/features/copilot/schemas';

// Like the web history: a deleted chat waits this long for Undo before the DELETE is sent.
export const UNDO_MS = 5000;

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
  const [deleting, setDeleting] = useState<ReadonlySet<string>>(() => new Set());
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const forget = (id: string) =>
    setDeleting((current) => new Set([...current].filter((row) => row !== id)));
  const { mutateAsync: removeNow } = remove;

  // Leaving Wappi sends the deletes still waiting, as the web does on pagehide.
  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const [id, timer] of pending) {
        clearTimeout(timer);
        void deleteConversations(id)
          .then(() =>
            client.setQueryData<Conversation[]>(copilotKeys.conversations(homeId), (rows) =>
              rows?.filter((row) => row.id !== id),
            ),
          )
          .catch(() => {});
      }
      pending.clear();
    };
  }, [client, homeId]);

  function deleteLater(id: string) {
    setDeleting((current) => new Set(current).add(id));
    timers.current.set(
      id,
      setTimeout(() => {
        timers.current.delete(id);
        // Per call, not mutate's callback: TanStack skips that one when a later delete has started.
        removeNow(id)
          .catch(() => {})
          .finally(() => forget(id));
      }, UNDO_MS),
    );
  }

  function undo(id: string) {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    forget(id);
  }

  return { edit, remove, rate, deleting, deleteLater, undo };
}
