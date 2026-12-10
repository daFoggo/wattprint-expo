import { apiClient } from '@/lib/session';
import { vnDayKey } from '@/lib/format';

import {
  activityReadSchema,
  expectedReadSchema,
  overviewReadSchema,
  toActivity,
  yesterdayReadSchema,
} from './schemas';

const DAY = 86_400_000;

function midnight(now: number) {
  return Date.parse(`${vnDayKey(now)}T00:00:00+07:00`);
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

export async function fetchUsualDelta(now: number, signal?: AbortSignal) {
  const from = midnight(now);
  const query = new URLSearchParams({
    from: new Date(from).toISOString(),
    to: new Date(now + 3_600_000).toISOString(),
  });
  const hours = await apiClient.request(`/expected?${query}`, {
    schema: expectedReadSchema,
    signal,
  });
  let actual = 0;
  let usual = 0;
  for (const hour of hours) {
    const ts = Date.parse(hour.ts);
    if (ts < from || ts >= now || hour.kwh === null) continue;
    actual += hour.kwh;
    usual += hour.p50;
  }
  return usual > 0 ? (actual - usual) / usual : null;
}

export async function fetchYesterday(now: number, signal?: AbortSignal) {
  const until = midnight(now);
  const since = until - DAY;
  const query = new URLSearchParams({
    since: new Date(since).toISOString(),
    until: new Date(until).toISOString(),
    max_points: '2',
  });
  const rows = await apiClient.request(`/energy/series?${query}`, {
    schema: yesterdayReadSchema,
    signal,
  });
  const row = rows.find(({ ts }) => Date.parse(ts) === since);
  return row ? row.energy_wh / 1000 : null;
}

export async function fetchActivity(now: number, signal?: AbortSignal) {
  const rows = await apiClient.request('/energy/activity', { schema: activityReadSchema, signal });
  const today = midnight(now);
  return rows
    .map(toActivity)
    .filter(({ at }) => at >= today)
    .sort((a, b) => b.at - a.at);
}
