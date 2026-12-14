import { DAY_MS, VN_OFFSET_MS } from '@/lib/time';

import type { Conversation } from './schemas';

export type HistoryGroup =
  'pinned' | 'today' | 'yesterday' | 'week' | 'month' | `${number}-${number}`;

// The day number in Vietnam time, so groups turn over at local midnight.
const vnDay = (ms: number) => Math.floor((ms + VN_OFFSET_MS) / DAY_MS);

/** Groups chats like the web history: pinned, then by age; older chats by month (YYYY-M, Vietnam time). */
export function historyGroups(rows: readonly Conversation[], now: number) {
  const today = vnDay(now);
  const groups = new Map<HistoryGroup, Conversation[]>();
  const sorted = [...rows].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt,
  );
  for (const row of sorted) {
    const days = today - vnDay(row.updatedAt);
    const local = new Date(row.updatedAt + VN_OFFSET_MS);
    const group: HistoryGroup = row.pinned
      ? 'pinned'
      : days <= 0
        ? 'today'
        : days === 1
          ? 'yesterday'
          : days < 7
            ? 'week'
            : days < 30
              ? 'month'
              : `${local.getUTCFullYear()}-${local.getUTCMonth() + 1}`;
    groups.set(group, [...(groups.get(group) ?? []), row]);
  }
  return [...groups.entries()];
}
