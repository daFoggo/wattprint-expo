import { useMutation, useQueryClient } from '@tanstack/react-query';

import { markInboxRead } from '@/features/notifications/api';
import { notificationKeys } from '@/features/notifications/queries';
import type { InboxNotification } from '@/features/notifications/schemas';

export function useMarkNotificationRead() {
  const client = useQueryClient();
  const key = notificationKeys.inbox();

  return useMutation({
    mutationFn: (id: string) => markInboxRead(id),
    onMutate: async (id) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<InboxNotification[]>(key);
      if (previous) {
        const now = new Date().toISOString();
        client.setQueryData<InboxNotification[]>(
          key,
          previous.map((item) =>
            item.id === id && item.read_at === null ? { ...item, read_at: now } : item,
          ),
        );
      }
      return { previous };
    },
    onError: (_error, _id, context) => {
      if (context?.previous) client.setQueryData<InboxNotification[]>(key, context.previous);
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: key });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const client = useQueryClient();
  const key = notificationKeys.inbox();

  return useMutation({
    mutationFn: () => markInboxRead(),
    onMutate: async () => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<InboxNotification[]>(key);
      if (previous) {
        const now = new Date().toISOString();
        client.setQueryData<InboxNotification[]>(
          key,
          previous.map((item) => (item.read_at === null ? { ...item, read_at: now } : item)),
        );
      }
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) client.setQueryData<InboxNotification[]>(key, context.previous);
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: key });
    },
  });
}
