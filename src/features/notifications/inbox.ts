import { z } from 'zod';

import { formatVnDayLabel, vnDayKey } from '@/lib/format';
import { notificationRoute, type NotificationRoute } from '@/features/notifications/routes';
import { DAY_MS } from '@/lib/time';

import type { InboxNotification } from './schemas';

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
  const yesterday = vnDayKey(now - DAY_MS);
  const groups: Record<'today' | 'yesterday' | 'older', InboxNotification[]> = {
    today: [],
    yesterday: [],
    older: [],
  };

  for (const row of rows) {
    const day = vnDayKey(row.createdAt);
    groups[day === today ? 'today' : day === yesterday ? 'yesterday' : 'older'].push(row);
  }
  return groups;
}
