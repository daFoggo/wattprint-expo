import { vnDayKey } from '@/lib/format';
import { DAY_MS } from '@/lib/time';

import { saving, type Tier, verdict, weekOf } from './math';
import type { PlanDay } from './schemas';

export function planStartOptions(earliest: string, end: string, now: number) {
  const today = vnDayKey(now);
  const latest = Math.min(Date.parse(today), Date.parse(end));
  const length = Math.max(0, Math.round((latest - Date.parse(earliest)) / DAY_MS) + 1);
  return Array.from({ length }, (_, i) => vnDayKey(latest - i * DAY_MS));
}

export function planWeeklyOutcomes(days: PlanDay[], start: string, sigma: number | null) {
  const weeks = new Map<number, { saved: number; count: number }>();
  for (const day of days) {
    const week = weekOf(start, day.date) + 1;
    const group = weeks.get(week) ?? { saved: 0, count: 0 };
    group.saved += day.expected - day.actual;
    group.count += 1;
    weeks.set(week, group);
  }
  return [...weeks.entries()].map(([week, { saved, count }]) => ({
    week,
    saved,
    band: sigma === null ? null : 2 * sigma * Math.sqrt(count),
    outcome: verdict(saved, sigma, count),
  }));
}

export function planProgress(
  days: PlanDay[],
  actions: { kwh: number }[],
  tariff?: { forecastKwh: number; tiers: Tier[]; vat: number },
) {
  const saved = days.reduce((sum, day) => sum + day.expected - day.actual, 0);
  const target = actions.reduce((sum, action) => sum + action.kwh, 0);
  const percent = (actual: number, goal: number) =>
    goal > 0 ? Math.max(0, Math.min(100, (actual / goal) * 100)) : 0;
  if (!tariff?.tiers.length) return { saved, target, percent: percent(saved, target) };
  const worth = (kwh: number) => saving(tariff.forecastKwh, kwh, tariff.tiers, tariff.vat);
  const savedAmount = worth(saved);
  const targetAmount = worth(target);
  return { saved, target, savedAmount, targetAmount, percent: percent(savedAmount, targetAmount) };
}
