import { apiClient } from '@/lib/auth/session';
import { vnDayKey } from '@/lib/format';

import { activityReadSchema, expectedReadSchema, overviewReadSchema, toActivity } from './schemas';

function vnMidnight(day: string) {
  return Date.parse(`${day}T00:00:00+07:00`);
}

export async function fetchOverview(signal?: AbortSignal) {
  const overview = await apiClient.request('/energy/overview', {
    schema: overviewReadSchema,
    signal,
  });
  return {
    watts: overview.live?.watts ?? null,
    todayKwh: overview.today?.kwh ?? null,
  };
}

export async function fetchTodayUsual(now: number, signal?: AbortSignal) {
  const from = vnMidnight(vnDayKey(now));
  if (from === now) return null;
  const query = new URLSearchParams({
    from: new Date(from).toISOString(),
    to: new Date(now).toISOString(),
  });
  const hours = await apiClient.request(`/expected?${query}`, {
    schema: expectedReadSchema,
    signal,
  });
  let actual = 0;
  let expected = 0;
  let matched = false;
  for (const hour of hours) {
    const ts = Date.parse(hour.ts);
    if (ts < from || ts >= now || hour.kwh === null) continue;
    actual += hour.kwh;
    expected += hour.p50;
    matched = true;
  }
  return matched ? { actual, expected } : null;
}

export async function fetchActivity(signal?: AbortSignal) {
  const rows = await apiClient.request('/energy/activity', { schema: activityReadSchema, signal });
  return rows.map(toActivity).sort((a, b) => b.at - a.at);
}
