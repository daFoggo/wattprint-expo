import { vnDayKey } from '@/lib/format';

import type { Outbound } from './schemas';

// One line per local day, receiver, kinds of data and detail, with how many calls: newest first, as they came.
export function groupOutbound(rows: Outbound) {
  const groups = new Map<
    string,
    { day: string; party: string; data: string[]; detail: string | null; count: number }
  >();
  for (const { created_at, party, data, detail } of rows) {
    const day = vnDayKey(created_at);
    const key = JSON.stringify([day, party, data, detail]);
    const group = groups.get(key);
    if (group) group.count++;
    else groups.set(key, { day, party, data, detail, count: 1 });
  }
  return [...groups.values()];
}
