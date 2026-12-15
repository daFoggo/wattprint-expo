import { vnDayKey } from '@/lib/format';
import { DAY_MS } from '@/lib/time';

import type { WatchMetric } from './schemas';
import { lineScale, toKwh, type AlertSource } from './sources';

export type TemplateKey = 'daily' | 'cycle' | 'power' | DeviceLevel | 'device_on' | 'device_off';

export const RUN_MINUTES = [15, 30, 60, 120, 240] as const;
const DEVICE_LEVELS = ['device_run_min', 'device_power_w', 'device_kwh_today'] as const;
export type DeviceLevel = (typeof DEVICE_LEVELS)[number];

export const deviceLevels = (daily: boolean): readonly DeviceLevel[] =>
  daily ? ['device_kwh_today'] : DEVICE_LEVELS;

/** One choice in the add panel: what it watches, the unit it is set in, and its default from the home's history. */
export type Template = {
  key: TemplateKey;
  group: 'money' | 'device' | 'home';
  metric: WatchMetric;
  unit: 'vnd' | 'kwh' | 'w' | 'min' | null;
  history: number[];
  start: number;
  step: number;
};

function fromSource(s: AlertSource, group: Template['group']): Template {
  const history = s.data.map((d) => d.value);
  // Too little history for a quartile: start from the figure now, money in 1,000 ₫ steps, the rest in single ones.
  const step = s.unit === 'vnd' ? 1000 : 1;
  const scale =
    history.length >= 2
      ? lineScale(history)
      : { start: Math.round((s.now ?? 0) / step) * step, step };
  return {
    key: s.key,
    group,
    metric: s.metric,
    unit: s.unit,
    history,
    ...scale,
  };
}

/** The panel's templates, money first, then devices (only with named devices), then the whole home. */
export function templatesFor(sources: AlertSource[], hasDevices: boolean): Template[] {
  const by = (k: AlertSource['key']) => sources.find((s) => s.key === k);
  const money = (['daily', 'cycle'] as const).flatMap((k) => {
    const s = by(k);
    return s ? [fromSource(s, 'money')] : [];
  });
  const devices: Template[] = hasDevices
    ? [
        {
          key: 'device_run_min',
          group: 'device',
          metric: 'device_run_min',
          unit: 'min',
          history: [],
          start: 30,
          step: 15,
        },
        {
          key: 'device_on',
          group: 'device',
          metric: 'device_on',
          unit: null,
          history: [],
          start: 0,
          step: 1,
        },
        {
          key: 'device_off',
          group: 'device',
          metric: 'device_off',
          unit: null,
          history: [],
          start: 0,
          step: 1,
        },
      ]
    : [];
  const power = by('power');
  return [...money, ...devices, ...(power ? [fromSource(power, 'home')] : [])];
}

/** How many past points pass the threshold ("would have alerted N times"); null with too little history to say. */
export function previewCount(history: number[], threshold: number): number | null {
  return history.length < 2 ? null : history.filter((v) => v > threshold).length;
}

/** Days the device ran in the last 7 Vietnam days, today included (web device-alerts "ran"). */
export function activeDeviceDays(days: readonly { date: string; kwh: number }[], now: number) {
  const first = vnDayKey(now - 6 * DAY_MS);
  const today = vnDayKey(now);
  return days.filter(({ date, kwh }) => date >= first && date <= today && kwh > 0).length;
}

export function deviceLevelTemplate(
  metric: DeviceLevel,
  days: readonly { kwh: number; peakW: number; longestMin: number }[],
  price: number | null,
): Template {
  const whole = days.slice(0, -1);
  const unit =
    metric === 'device_run_min' ? 'min' : metric === 'device_power_w' ? 'w' : price ? 'vnd' : 'kwh';
  const history = whole.map((day) => {
    if (metric === 'device_run_min') return day.longestMin;
    if (metric === 'device_power_w') return Math.round(day.peakW);
    return price ? Math.round(day.kwh * price) : day.kwh;
  });
  return { key: metric, group: 'device', metric, unit, history, ...lineScale(history) };
}

/** What a level or run-limit template saves (POST /insights/watches); a daily amount set in ₫ is saved as the kWh it buys. */
export function watchInput({
  template,
  value,
  price,
  repeat,
  deviceId,
  label,
}: {
  template: Template;
  value: number;
  price: number | null;
  repeat: boolean;
  deviceId: string;
  label: string;
}) {
  const isDevice = template.group === 'device';
  return {
    metric: template.metric,
    op: 'gt' as const,
    threshold:
      (template.key === 'daily' || template.key === 'device_kwh_today') &&
      template.unit === 'vnd' &&
      price
        ? toKwh(value, price)
        : value,
    label,
    ...(isDevice ? { device_id: deviceId } : {}),
    // A device rule fires on each run; once would end it at the first long run.
    repeat: isDevice ? true : repeat,
  };
}

export const watchTemplateGroups = ['money', 'device', 'home'] as const;
