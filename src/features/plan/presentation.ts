import { vnDayKey } from '@/lib/format';

import { weekOf } from './math';
import type { PlanDay } from './schemas';

export const DAY = 86_400_000;

export function planStartOptions(earliest: string, end: string, now: number) {
  const today = vnDayKey(now);
  const latest = Math.min(Date.parse(today), Date.parse(end));
  return Array.from({ length: 7 }, (_, i) => vnDayKey(latest - i * DAY)).filter(
    (date) => date >= earliest,
  );
}

export function planUsage(days: PlanDay[], start: string, view: 'day' | 'week') {
  if (view === 'day') return days;
  const weeks = new Map<number, PlanDay[]>();
  for (const day of days) {
    const week = weekOf(start, day.date);
    const group = weeks.get(week) ?? [];
    group.push(day);
    weeks.set(week, group);
  }
  return [...weeks.values()].map((group) => ({
    date: group[0].date,
    actual: group.reduce((total, day) => total + day.actual, 0) / group.length,
    expected: group.reduce((total, day) => total + day.expected, 0) / group.length,
  }));
}

export function actionResult(days: PlanDay[], deviceId: string | null, target: number) {
  const readings = deviceId ? days.flatMap((day) => day.devices[deviceId] ?? []) : [];
  return {
    measured: readings.length,
    met: readings.filter(({ actual, expected }) => expected - actual >= target).length,
  };
}

export function planProgress(days: PlanDay[], actions: { kwh: number }[]) {
  const saved = days.reduce((sum, day) => sum + day.expected - day.actual, 0);
  const target = actions.reduce((sum, action) => sum + action.kwh, 0);
  return {
    saved,
    target,
    percent: target > 0 ? Math.max(0, Math.min(100, (saved / target) * 100)) : 0,
  };
}
