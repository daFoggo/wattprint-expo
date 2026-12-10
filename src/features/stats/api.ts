import { z } from 'zod';

import { ApiError, errorCode } from '@/lib/errors';
import { apiClient } from '@/lib/session';

import { buildDailySeries, DAY, HOUR, localMidnight, type BaselineDay, type Day } from './days';
import {
  POWER_RANGES,
  todaySoFar,
  usualBand,
  usualWatts,
  type PowerPoint,
  type PowerRange,
} from './expected';
import {
  cohortReadSchema,
  expectedHourReadSchema,
  overviewReadSchema,
  seriesPointReadSchema,
  statsDeviceReadSchema,
  toCohort,
  toExpectedHour,
  type Cohort,
  type StatsToday,
} from './schemas';

export type PowerSeriesData = {
  range: PowerRange;
  now: number;
  points: PowerPoint[];
  coarsened: boolean;
  averageWatts: number | null;
  usual: number[] | null;
  band: ({ low: number; high: number } | null)[] | null;
  deltaVsUsual: number | null;
};

export type DailyStatsData = {
  now: number;
  byDay: boolean;
  days: Day[];
  baseline: BaselineDay[];
  today: StatsToday | null;
};

async function expectedOrEmpty(from: Date, to: Date, signal?: AbortSignal) {
  const query = new URLSearchParams({ from: from.toISOString(), to: to.toISOString() });
  try {
    const rows = await apiClient.request(`/expected?${query.toString()}`, {
      schema: z.array(expectedHourReadSchema),
      signal,
    });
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
    range === 'day'
      ? expectedOrEmpty(new Date(now - DAY - HOUR), new Date(now + HOUR), signal)
      : Promise.resolve([]),
  ]);

  const points: PowerPoint[] = series.map((p) => ({ ts: Date.parse(p.ts), watts: p.avg_w }));
  const coarsened = series.some((p) => p.coarsened);
  const averageWatts =
    points.length > 0 ? points.reduce((sum, p) => sum + p.watts, 0) / points.length : null;
  const steps = points.map((p) => p.ts);
  const usual = range === 'day' && expected.length > 0 ? usualWatts(steps, expected) : null;
  const band = range === 'day' && expected.length > 0 ? usualBand(steps, expected) : null;
  const compared = range === 'day' && expected.length > 0 ? todaySoFar(expected, now) : null;
  const deltaVsUsual =
    compared && compared.expected > 0
      ? (compared.actual - compared.expected) / compared.expected
      : null;

  return { range, now, points, coarsened, averageWatts, usual, band, deltaVsUsual };
}

export async function fetchDailyStats(
  byDay: boolean,
  now = Date.now(),
  signal?: AbortSignal,
): Promise<DailyStatsData> {
  const today = localMidnight(now);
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
    apiClient.request('/energy/overview', {
      schema: overviewReadSchema,
      signal,
    }),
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

export async function fetchRoomDevices(signal?: AbortSignal) {
  const devices = await apiClient.request('/energy/devices', {
    schema: z.array(statsDeviceReadSchema),
    signal,
  });
  return devices.map(({ month_kwh, ...device }) => ({ ...device, monthKwh: month_kwh }));
}
