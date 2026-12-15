import { DAY_MS } from '@/lib/time';

import { adviceRange, alwaysOnKwh, billFor, detectable, saving, tierOf, type Tier } from './math';
import type { PlanActionInput, PlanCreate } from './schemas';

export const MAX_ACTIONS = 3;
export const ALWAYS_ON = 'always_on';

export type Opportunity = {
  id: string;
  name?: string;
  avoidsTier?: number | null;
  range: { low: number; high: number };
  action: PlanActionInput;
};

type Cycle = { periodStart: string; periodEnd: string };

export function isCycleMatched(
  bill: Cycle,
  forecast: Cycle,
  basis: { periodEnd: string },
  today: string,
) {
  return (
    bill.periodEnd === basis.periodEnd &&
    forecast.periodEnd === basis.periodEnd &&
    forecast.periodStart === bill.periodStart &&
    basis.periodEnd >= today
  );
}

export function remainingPlanDays(today: string, end: string) {
  return Math.max(1, Math.round((Date.parse(end) - Date.parse(today)) / DAY_MS) + 1);
}

export function buildOpportunities<
  Advice extends {
    key: PlanActionInput['key'];
    savedKwh: number;
    savedAmount: number;
    avoidsTier: number | null;
  },
>(
  devices: {
    deviceId: string;
    name: string;
    errorPct: number | null;
    explain: { usualKwhDay: number } | null;
    advice: Advice[];
  }[],
  labelFor: (advice: Advice) => string,
): Opportunity[] {
  return devices.flatMap((device) =>
    device.advice.map((item) => ({
      id: `${device.deviceId}.${item.key}`,
      name: device.name,
      avoidsTier: item.avoidsTier,
      range: adviceRange(item.savedKwh, device.errorPct) ?? {
        low: item.savedKwh,
        high: item.savedKwh,
      },
      action: {
        device_id: device.deviceId,
        key: item.key,
        label: labelFor(item),
        kwh: item.savedKwh,
        amount: item.savedAmount,
        baseline: device.explain?.usualKwhDay ?? null,
        watts: null,
      },
    })),
  );
}

export function standbyOpportunity(
  watts: number,
  duration: number,
  label: string,
  load: number | null,
  forecast: number,
  tiers: Tier[],
  vat: number,
): Opportunity {
  const kwh = alwaysOnKwh(watts, duration);
  return {
    id: ALWAYS_ON,
    range: { low: kwh, high: kwh },
    action: {
      device_id: null,
      key: ALWAYS_ON,
      label,
      kwh,
      amount: saving(forecast, kwh, tiers, vat),
      baseline: load,
      watts,
    },
  };
}

export function summarizeSelection(
  opportunities: Opportunity[],
  picked: string[],
  forecast: number,
  tiers: Tier[],
  vat: number,
  duration: number,
  sigma: number | null,
) {
  const selected = opportunities.filter(({ id }) => picked.includes(id));
  const sum = (take: (item: Opportunity) => number) =>
    selected.reduce((total, item) => total + take(item), 0);
  const delta = sum(({ action }) => action.kwh);
  const tier = tierOf(forecast, tiers);
  return {
    selected,
    delta,
    tier,
    avoidsTier: tierOf(forecast - delta, tiers) < tier,
    signal: detectable(delta / duration, sigma, duration),
    low: sum(({ range }) => range.low),
    high: sum(({ range }) => range.high),
    before: billFor(forecast, tiers, vat),
    after: billFor(Math.max(0, forecast - delta), tiers, vat),
    amount: saving(forecast, delta, tiers, vat),
  };
}

export function buildCreatePlanInput(startOn: string, selected: Opportunity[]): PlanCreate {
  return { start_on: startOn, actions: selected.map(({ action }) => action) };
}
