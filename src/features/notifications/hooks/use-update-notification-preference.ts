import { useMutation, useQueryClient } from '@tanstack/react-query';

import { patchNotificationPreferences } from '@/features/notifications/api';
import { notificationKeys } from '@/features/notifications/queries';
import type {
  NotificationPreferences,
  NotificationPreferencesPatch,
} from '@/features/notifications/schemas';

export function useUpdateNotificationPreference() {
  const client = useQueryClient();
  const key = notificationKeys.preferences();

  // Every row stays live while one saves, so an earlier answer must not undo a later tap.
  const isLast = () => client.isMutating({ mutationKey: key, exact: true }) === 1;

  return useMutation({
    mutationKey: key,
    scope: { id: 'notification-preferences' },
    mutationFn: (patch: NotificationPreferencesPatch) => patchNotificationPreferences(patch),
    onMutate: async (patch) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<NotificationPreferences>(key);
      if (previous) {
        client.setQueryData<NotificationPreferences>(key, { ...previous, ...patch });
      }
      return { previous };
    },
    onError: (_error, patch, context) => {
      const previous = context?.previous;
      if (!previous) return;
      const undo = Object.fromEntries(
        Object.keys(patch).map((k) => [k, previous[k as keyof NotificationPreferences]]),
      );
      client.setQueryData<NotificationPreferences>(key, (now) => now && { ...now, ...undo });
    },
    onSuccess: (saved) => {
      if (isLast()) client.setQueryData<NotificationPreferences>(key, saved);
    },
    onSettled: () => {
      if (isLast()) void client.invalidateQueries({ queryKey: key });
    },
  });
}
