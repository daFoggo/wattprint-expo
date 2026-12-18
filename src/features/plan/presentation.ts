import { vnDayKey } from '@/lib/format';
import { DAY_MS } from '@/lib/time';

import { deviceVs, outcomeOf, saving, type Tier, verdict, weekOf } from './math';
import type { Plan, PlanDay, PlanRecord } from './schemas';

type PlanBill = { tiers: Tier[]; vatRate: number };
type Tariff = { forecastKwh: number; tiers: Tier[]; vat: number };

export function planStartOptions(earliest: string, end: string, now: number) {
  const today = vnDayKey(now);
  const latest = Math.min(Date.parse(today), Date.parse(end));
  const length = Math.max(0, Math.round((latest - Date.parse(earliest)) / DAY_MS) + 1);
  return Array.from({ length }, (_, i) => vnDayKey(latest - i * DAY_MS));
}

export function planWeeklyOutcomes(days: PlanDay[], start: string, sigma: number | null) {
  const weeks = new Map<number, { saved: number; count: number }>();
  for (const day of days) {
    if (day.away) continue;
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

export function planProgress(days: PlanDay[], actions: { kwh: number }[], tariff?: Tariff) {
  const counted = days.filter((day) => !day.away);
  const saved = counted.reduce((sum, day) => sum + day.expected - day.actual, 0);
  const target = actions.reduce((sum, action) => sum + action.kwh, 0);
  const percent = (actual: number, goal: number) =>
    goal > 0 ? Math.max(0, Math.min(100, (actual / goal) * 100)) : 0;
  if (!tariff?.tiers.length) return { saved, target, percent: percent(saved, target) };
  const worth = (kwh: number) => saving(tariff.forecastKwh, kwh, tariff.tiers, tariff.vat);
  const savedAmount = worth(saved);
  const targetAmount = worth(target);
  return { saved, target, savedAmount, targetAmount, percent: percent(savedAmount, targetAmount) };
}

export function progressForPlan(plan: Plan, bill?: PlanBill | null) {
  return planProgress(
    plan.days,
    plan.actions,
    bill ? { forecastKwh: plan.forecastKwh, tiers: bill.tiers, vat: bill.vatRate } : undefined,
  );
}

function planWindowEnd(plan: Plan, today: string, stoppedAt?: string | null) {
  const afterEnd = vnDayKey(Date.parse(plan.endOn) + DAY_MS);
  const stoppedOn = stoppedAt ? vnDayKey(stoppedAt) : afterEnd;
  return [today, afterEnd, stoppedOn].sort()[0];
}

export function planDeviceWindow(plan: Plan, today: string, stoppedAt?: string | null) {
  const until = planWindowEnd(plan, today, stoppedAt);
  const deviceIds = [
    ...new Set(
      plan.actions.flatMap(({ deviceId, baseline }) =>
        deviceId &&
        baseline !== null &&
        plan.startOn < until &&
        !plan.days.some((point) => point.devices[deviceId] && point.date < until)
          ? [deviceId]
          : [],
      ),
    ),
  ];
  return { until, deviceIds };
}

export function planMetrics(
  plan: Plan,
  record: PlanRecord | undefined,
  today: string,
  bill?: PlanBill | null,
) {
  const progress = progressForPlan(plan, bill);
  const until = planWindowEnd(plan, today, record?.stoppedAt);
  const duration = Math.max(
    1,
    Math.round((Date.parse(plan.endOn) - Date.parse(plan.startOn)) / DAY_MS) + 1,
  );
  const day = Math.max(
    1,
    Math.min(
      duration,
      duration - Math.round((Date.parse(plan.endOn) - Date.parse(today)) / DAY_MS),
    ),
  );
  const countedDays = plan.days.filter((d) => !d.away);
  const actualDays = countedDays.length;
  const allowed = actualDays
    ? Math.max(
        0,
        countedDays.reduce((sum, data) => sum + data.expected, 0) / actualDays -
          progress.target / duration,
      )
    : 0;
  return {
    ...progress,
    until,
    duration,
    day,
    outcome: verdict(progress.saved, plan.sigma, actualDays),
    completed: record ? outcomeOf(record) : null,
    actualDays,
    allowed,
    weeks: planWeeklyOutcomes(plan.days, plan.startOn, plan.sigma),
  };
}

export function planDeviceSeries(plan: Plan, deviceId?: string) {
  return deviceId ? plan.days.map((point) => point.devices[deviceId] ?? null) : [];
}

export function planActionComparisons(
  plan: Plan,
  until: string,
  deviceDaysById?: ReadonlyMap<string, Parameters<typeof deviceVs>[2]>,
) {
  return plan.actions.map((action) => ({
    action,
    vs: action.deviceId
      ? deviceVs(
          plan.days,
          action.deviceId,
          deviceDaysById?.get(action.deviceId) ?? [],
          action.baseline,
          plan.startOn,
          until,
        )
      : null,
  }));
}

export function summarizePlanHistory(records: PlanRecord[], bill?: PlanBill | null) {
  const plans = records.map((plan) => ({ plan, result: outcomeOf(plan) }));
  const byYear = new Map<string, typeof plans>();
  for (const row of plans) {
    const year = row.plan.startOn.slice(0, 4);
    const group = byYear.get(year) ?? [];
    group.push(row);
    byYear.set(year, group);
  }
  const total = plans.reduce((sum, { result }) => sum + result.saved, 0);
  const worth = bill?.tiers.length
    ? plans.reduce((sum, { plan }) => sum + (progressForPlan(plan, bill).savedAmount ?? 0), 0)
    : null;
  return { plans, byYear, total, worth };
}

/** Normalized [0, 1] shaded range bands for contiguous away days in a plan's day sequence. */
export function planAwayBands(
  days: readonly PlanDay[],
  label: string,
): { start: number; end: number; label: string }[] {
  const count = days.length;
  if (count === 0) return [];
  const bands: { start: number; end: number; label: string }[] = [];
  let runStart: number | null = null;
  for (let i = 0; i < count; i++) {
    if (days[i].away) {
      runStart ??= i;
    } else if (runStart !== null) {
      bands.push({ start: runStart / count, end: i / count, label });
      runStart = null;
    }
  }
  if (runStart !== null) {
    bands.push({ start: runStart / count, end: 1, label });
  }
  return bands;
}
