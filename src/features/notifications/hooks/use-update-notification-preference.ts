import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { patchNotificationPreferences } from '@/features/notifications/api';
import { notificationKeys } from '@/features/notifications/queries';
import type {
  NotificationPreferences,
  NotificationPreferencesPatch,
} from '@/features/notifications/schemas';

// Confirmed server value per field while a queue of taps is in flight, so a failed tap neither
// flickers ahead of a queued tap nor rolls back to an earlier unconfirmed optimistic write.
const baselines = new WeakMap<QueryClient, NotificationPreferencesPatch>();

export function useUpdateNotificationPreference() {
  const client = useQueryClient();
  const key = notificationKeys.preferences();

  // Every row stays live while one saves, so an earlier answer must not undo a later tap.
  const isLast = () => client.isMutating({ mutationKey: key, exact: true }) === 1;
  const pendingFor = (field: keyof NotificationPreferences) =>
    client
      .getMutationCache()
      .findAll({ mutationKey: key, exact: true, status: 'pending' })
      .filter((mutation) => {
        const vars = mutation.state.variables as NotificationPreferencesPatch | undefined;
        return vars != null && field in vars;
      }).length;

  return useMutation({
    mutationKey: key,
    scope: { id: 'notification-preferences' },
    mutationFn: (patch: NotificationPreferencesPatch) => patchNotificationPreferences(patch),
    onMutate: async (patch) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<NotificationPreferences>(key);
      if (previous) {
        const baseline = baselines.get(client) ?? {};
        for (const field of Object.keys(patch) as (keyof NotificationPreferences)[]) {
          if (baseline[field] === undefined) baseline[field] = previous[field];
        }
        baselines.set(client, baseline);
        client.setQueryData<NotificationPreferences>(key, { ...previous, ...patch });
      }
    },
    onError: (_error, patch) => {
      const baseline = baselines.get(client);
      if (!baseline) return;
      const undo: NotificationPreferencesPatch = {};
      for (const field of Object.keys(patch) as (keyof NotificationPreferences)[]) {
        if (pendingFor(field) > 1) continue;
        if (baseline[field] !== undefined) undo[field] = baseline[field];
        delete baseline[field];
      }
      if (Object.keys(undo).length > 0) {
        client.setQueryData<NotificationPreferences>(key, (now) => now && { ...now, ...undo });
      }
    },
    onSuccess: (saved, patch) => {
      const baseline = baselines.get(client);
      if (baseline) {
        for (const field of Object.keys(patch) as (keyof NotificationPreferences)[]) {
          if (pendingFor(field) > 1) baseline[field] = saved[field];
          else delete baseline[field];
        }
      }
      if (isLast()) client.setQueryData<NotificationPreferences>(key, saved);
    },
    onSettled: () => {
      if (isLast()) {
        baselines.delete(client);
        void client.invalidateQueries({ queryKey: key });
      }
    },
  });
}
