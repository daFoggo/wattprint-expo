import type { QueryClient, QueryKey } from '@tanstack/react-query';

import { alertsKeys } from '@/features/alerts/queries';
import { notificationKeys } from '@/features/notifications/queries';
import { planKeys } from '@/features/plan/queries';

/** The server says which resource changed (`ActionResult.resources`); this maps it to our keys. */
const keysFor = (homeId: string): Record<string, QueryKey> => ({
  watches: alertsKeys.watches(homeId),
  alerts: alertsKeys.inbox(homeId),
  plan: planKeys.home(homeId),
  notification_prefs: notificationKeys.preferences(),
  notifications: notificationKeys.inbox(),
});

/**
 * Refreshes what the resources cover. A preference switch still saving would be overwritten by an
 * older server copy, so that key waits until the pending mutation settles.
 */
export async function invalidateResources(
  client: QueryClient,
  homeId: string,
  resources: readonly string[],
) {
  const keys = keysFor(homeId);
  await Promise.all(
    resources.map(async (resource) => {
      const queryKey = Object.hasOwn(keys, resource) ? keys[resource] : undefined;
      if (!queryKey) return;
      if (resource === 'notification_prefs') {
        await Promise.allSettled(
          client
            .getMutationCache()
            .findAll({ mutationKey: queryKey, exact: true, status: 'pending' })
            .map((mutation) => mutation.continue()),
        );
      }
      await client.invalidateQueries({ queryKey });
    }),
  );
}
