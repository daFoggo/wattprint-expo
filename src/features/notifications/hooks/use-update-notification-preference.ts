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

  return useMutation({
    mutationKey: key,
    mutationFn: (patch: NotificationPreferencesPatch) => patchNotificationPreferences(patch),
    onMutate: async (patch) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<NotificationPreferences>(key);
      if (previous) {
        client.setQueryData<NotificationPreferences>(key, { ...previous, ...patch });
      }
      return { previous };
    },
    onError: (_error, _patch, context) => {
      if (context?.previous) {
        client.setQueryData<NotificationPreferences>(key, context.previous);
      }
    },
    onSuccess: (saved) => {
      client.setQueryData<NotificationPreferences>(key, saved);
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: key });
    },
  });
}
