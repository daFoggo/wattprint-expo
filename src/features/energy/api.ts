import { z } from 'zod';

import { ApiError, errorCode } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';
import { vnDayKey } from '@/lib/format';
import { DAY_MS as DAY, HOUR_MS as HOUR, vnMidnight } from '@/lib/time';

import { buildDailySeries } from './days';
import {
  POWER_RANGES,
  lastDaySoFar,
  usualWatts,
  type PowerPoint,
  type PowerRange,
} from './expected';
import {
  activityReadSchema,
  awayPeriodReadSchema,
  cohortReadSchema,
  expectedHourReadSchema,
  expectedReadSchema,
  overviewReadSchema,
  seriesPointReadSchema,
  statsOverviewReadSchema,
  toActivity,
  toAwayPeriod,
  toCohort,
  toExpectedHour,
  type AwayPeriod,
  type Cohort,
  type DailyStatsData,
  type PowerSeriesData,
} from './schemas';

const readOverview = <T>(schema: z.ZodType<T>, signal?: AbortSignal) =>
  apiClient.request('/energy/overview', { schema, signal });

function readExpected<T>(from: number, to: number, schema: z.ZodType<T>, signal?: AbortSignal) {
  const query = new URLSearchParams({
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString(),
  });
  return apiClient.request(`/expected?${query}`, { schema, signal });
}

export async function fetchOverview(signal?: AbortSignal) {
  const overview = await readOverview(overviewReadSchema, signal);
  return {
    watts: overview.live?.watts ?? null,
    todayKwh: overview.today?.kwh ?? null,
  };
}

export async function fetchTodayUsual(now: number, signal?: AbortSignal) {
  const from = vnMidnight(vnDayKey(now));
  if (from === now) return null;
  const hours = await readExpected(from, now, expectedReadSchema, signal);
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

async function expectedOrEmpty(from: number, to: number, signal?: AbortSignal) {
  try {
    const rows = await readExpected(from, to, z.array(expectedHourReadSchema), signal);
    return rows.map(toExpectedHour);
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 403 &&
      errorCode(error) === 'detail_restricted'
    ) {
      return [];
    }
    throw error;
  }
}

export async function fetchPowerSeries(
  range: PowerRange,
  now = Date.now(),
  signal?: AbortSignal,
): Promise<PowerSeriesData> {
  const { days, maxPoints } = POWER_RANGES[range];
  const since = new Date(now - days * DAY);
  const until = new Date(now);
  const query = new URLSearchParams({
    since: since.toISOString(),
    until: until.toISOString(),
    max_points: String(maxPoints),
  });

  const [series, expected] = await Promise.all([
    apiClient.request(`/energy/series?${query.toString()}`, {
      schema: z.array(seriesPointReadSchema),
      signal,
    }),
    range === 'day' ? expectedOrEmpty(now - DAY - HOUR, now + HOUR, signal) : Promise.resolve([]),
  ]);

  const points: PowerPoint[] = series.map((p) => ({ ts: Date.parse(p.ts), watts: p.avg_w }));
  const coarsened = series.some((p) => p.coarsened);
  const averageWatts =
    points.length > 0 ? points.reduce((sum, p) => sum + p.watts, 0) / points.length : null;
  const steps = points.map((p) => p.ts);
  const usual = range === 'day' && expected.length > 0 ? usualWatts(steps, expected) : null;
  const compared = range === 'day' && expected.length > 0 ? lastDaySoFar(expected, now) : null;
  const deltaVsUsual =
    compared && compared.expected > 0
      ? (compared.actual - compared.expected) / compared.expected
      : null;

  return { range, now, points, coarsened, averageWatts, usual, deltaVsUsual };
}

export async function fetchDailyStats(
  byDay: boolean,
  now = Date.now(),
  signal?: AbortSignal,
): Promise<DailyStatsData> {
  const today = vnMidnight(now);
  const query = new URLSearchParams({
    since: new Date(today - 89 * DAY).toISOString(),
    until: new Date(now).toISOString(),
    max_points: '90',
  });

  const [series, overview] = await Promise.all([
    apiClient.request(`/energy/series?${query.toString()}`, {
      schema: z.array(seriesPointReadSchema),
      signal,
    }),
    readOverview(statsOverviewReadSchema, signal),
  ]);

  const { days, baseline } = buildDailySeries(
    series.map((p) => ({ ts: p.ts, energyWh: p.energy_wh, minW: p.min_w })),
    now,
    byDay,
    overview.today?.kwh ?? null,
  );

  return {
    now,
    byDay,
    days,
    baseline,
    today: overview.today
      ? { kwh: overview.today.kwh, typicalKwh: overview.today.typical_kwh }
      : null,
  };
}

// 404 `cohort_too_small` / `home_not_found`: fewer than 10 comparable homes is data (null), not a failure.
export async function fetchCohort(signal?: AbortSignal): Promise<Cohort | null> {
  try {
    const read = await apiClient.request('/insights/cohort', {
      schema: cohortReadSchema,
      signal,
    });
    return toCohort(read);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      const code = errorCode(error);
      if (code === 'cohort_too_small' || code === 'home_not_found') return null;
    }
    throw error;
  }
}

export async function fetchAwayPeriods(
  now = Date.now(),
  signal?: AbortSignal,
): Promise<AwayPeriod[]> {
  const query = new URLSearchParams({
    since: new Date(now - 90 * DAY).toISOString(),
    until: new Date(now).toISOString(),
  });
  const rows = await apiClient.request(`/energy/away?${query.toString()}`, {
    schema: z.array(awayPeriodReadSchema),
    signal,
  });
  return rows.map(toAwayPeriod);
}
