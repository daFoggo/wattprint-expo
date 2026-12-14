import type { Bar } from '@/components/charts/bar-chart';

import type {
  DeviceDay,
  DeviceForecastDay,
  DeviceForecastExplain,
  DeviceForecastFactor,
} from './schemas';

const MAX_FORECAST_DAYS = 7;

// Percent positions of a day's P10-P90 band and P50 on a track ending at `max` kWh (matches web).
export function forecastBand(
  day: DeviceForecastDay,
  max: number,
): { low: number; high: number; mid: number } | null {
  if (day.kwh === null || max <= 0) return null;
  const at = (value: number) => Math.min(100, Math.max(0, (value / max) * 100));
  return {
    low: at(day.kwhP10 ?? day.kwh),
    high: at(day.kwhP90 ?? day.kwh),
    mid: at(day.kwh),
  };
}

export function forecastTrackMax(days: readonly DeviceForecastDay[]): number {
  return Math.max(0, ...days.map((day) => day.kwhP90 ?? day.kwh ?? 0));
}

export function forecastWeekTotals(days: readonly DeviceForecastDay[]): {
  kwh: number;
  amount: number;
} {
  return days.reduce(
    (totals, day) => ({
      kwh: totals.kwh + (day.kwh ?? 0),
      amount: totals.amount + (day.amount ?? 0),
    }),
    { kwh: 0, amount: 0 },
  );
}

// The week against usual: "up" or "down" by whole percent, or "same" within 5% (matches web).
export function forecastVersusUsual(explain: DeviceForecastExplain): {
  dir: 'up' | 'down' | 'same';
  pct: number;
} {
  if (explain.usualKwhDay <= 0) return { dir: 'same', pct: 0 };
  const change = (explain.forecastKwhDay - explain.usualKwhDay) / explain.usualKwhDay;
  const pct = Math.round(Math.abs(change) * 100);
  return { dir: pct < 5 ? 'same' : change > 0 ? 'up' : 'down', pct };
}

export function forecastEvidenceDir(factor: DeviceForecastFactor): 'up' | 'down' {
  if (factor.now === null || factor.before === null) return factor.kwhDay >= 0 ? 'up' : 'down';
  return factor.now >= factor.before ? 'up' : 'down';
}

export function deviceMonthDays<T extends Pick<DeviceDay, 'date'>>(days: readonly T[]) {
  const month = days.at(-1)?.date.slice(0, 7);
  return days.filter(({ date }) => date.slice(0, 7) === month);
}

export function buildDeviceDailyBars(
  days: readonly DeviceDay[],
  forecastDays: readonly DeviceForecastDay[] = [],
): Bar[] {
  const recent = deviceMonthDays(days);
  const lastActualDay = recent.at(-1)?.date;
  const actualBars: Bar[] = recent.map((day, index) => ({
    key: day.date,
    value: day.kwh,
    current: index === recent.length - 1,
  }));

  const projectedBars: Bar[] = [];
  for (const day of forecastDays) {
    if (projectedBars.length >= MAX_FORECAST_DAYS) break;
    if (day.kwh === null || (lastActualDay !== undefined && day.date <= lastActualDay)) continue;
    projectedBars.push({
      key: `forecast-${day.date}`,
      value: day.kwh,
      projected: true,
    });
  }

  return [...actualBars, ...projectedBars];
}
