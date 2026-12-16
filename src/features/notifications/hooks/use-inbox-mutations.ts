import { useMutation, useQueryClient } from '@tanstack/react-query';

import { markInboxRead } from '@/features/notifications/api';
import { notificationKeys } from '@/features/notifications/queries';
import type { InboxNotification } from '@/features/notifications/schemas';

const readKey = ['notifications', 'mark-read'];

/** Quick taps overlap, so each mark undoes only its own rows. */
function useMarkRead<V>(
  send: (vars: V) => Promise<unknown>,
  matches: (row: InboxNotification, vars: V) => boolean,
) {
  const client = useQueryClient();
  const key = notificationKeys.inbox();
  const setReadAt = (ids: Set<string>, readAt: string | null) =>
    client.setQueryData<InboxNotification[]>(key, (rows) =>
      rows?.map((row) => (ids.has(row.id) ? { ...row, readAt } : row)),
    );

  return useMutation({
    mutationKey: readKey,
    mutationFn: send,
    onMutate: async (vars: V) => {
      await client.cancelQueries({ queryKey: key });
      const rows = client.getQueryData<InboxNotification[]>(key) ?? [];
      const marked = new Set(
        rows.filter((row) => row.readAt === null && matches(row, vars)).map((row) => row.id),
      );
      setReadAt(marked, new Date().toISOString());
      return { marked };
    },
    onError: (_error, _vars, context) => {
      if (context) setReadAt(context.marked, null);
    },
    // A refetch while another mark is in flight would show that row unread again.
    onSettled: () => {
      if (client.isMutating({ mutationKey: readKey }) === 1) {
        void client.invalidateQueries({ queryKey: key });
      }
    },
  });
}

export const useMarkNotificationRead = () =>
  useMarkRead(
    (id: string) => markInboxRead(id),
    (row, id) => row.id === id,
  );

export const useMarkAllNotificationsRead = () =>
  useMarkRead<void>(
    () => markInboxRead(),
    () => true,
  );
