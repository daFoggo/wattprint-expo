import { z } from 'zod';

import { formatVnDayLabel, vnDayKey } from '@/lib/format';

import type { InboxNotification } from './schemas';

export type KnownNotificationRoute = '/alerts' | '/money' | '/plan' | '/stats';
export type NotificationRoute = KnownNotificationRoute | '/notifications';

export function knownNotificationRoute(target: unknown): KnownNotificationRoute | null {
  switch (target) {
    case 'alerts':
      return '/alerts';
    case 'bill':
      return '/money';
    case 'plan':
      return '/plan';
    case 'stats':
      return '/stats';
    default:
      return null;
  }
}

export function notificationRoute(target: unknown): NotificationRoute {
  return knownNotificationRoute(target) ?? '/notifications';
}

const pushTap = z.object({ notification_id: z.uuid(), target: z.unknown() });

export function parsePushTap(data: unknown): { id: string; path: NotificationRoute } | null {
  const parsed = pushTap.safeParse(data);
  if (!parsed.success) return null;
  return { id: parsed.data.notification_id, path: notificationRoute(parsed.data.target) };
}

export function isTierWarningNotification(item: Pick<InboxNotification, 'kind' | 'target'>) {
  return item.kind === 'tier_near' || item.target === 'bill';
}

export function formatNotificationTime(
  value: number | string,
  locale: string,
  includeDate = false,
) {
  return formatVnDayLabel(
    value,
    locale,
    includeDate
      ? { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }
      : { hour: '2-digit', minute: '2-digit' },
  );
}

export function notificationGroups(rows: InboxNotification[], now = Date.now()) {
  const today = vnDayKey(now);
  const yesterday = vnDayKey(now - 86_400_000);
  const groups: Record<'today' | 'yesterday' | 'older', InboxNotification[]> = {
    today: [],
    yesterday: [],
    older: [],
  };

  for (const row of rows) {
    const day = vnDayKey(row.created_at);
    groups[day === today ? 'today' : day === yesterday ? 'yesterday' : 'older'].push(row);
  }
  return groups;
}
