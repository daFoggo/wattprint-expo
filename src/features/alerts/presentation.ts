import type { TFunction } from 'i18next';

import { ApiError, NetworkError, errorCode } from '@/lib/errors';
import { formatCurrency, formatNumber, formatVnDayLabel, vnDayKey } from '@/lib/format';
import { DAY_MS } from '@/lib/time';

import { metricUnit, type Alert, type Watch, type WatchMetric } from './schemas';

export function formatFigure(value: number, unit: string, locale: string) {
  if (unit === 'vnd') return formatCurrency(value, locale, 'VND');
  if (unit === 'min') {
    return formatNumber(value, locale, {
      style: 'unit',
      unit: 'minute',
      unitDisplay: 'long',
      maximumFractionDigits: 0,
    });
  }
  const number = formatNumber(value, locale, { maximumFractionDigits: unit === 'w' ? 0 : 2 });
  const suffix = unit === 'kwh' ? 'kWh' : unit === 'w' ? 'W' : unit;
  return suffix ? `${number} ${suffix}` : number;
}

const DEVICE_SIGNALS = ['daily', 'long_run', 'odd_hour', 'denser'] as const;
const SAVE_CODES = [
  'already_crossed',
  'too_many',
  'no_tariff',
  'no_device',
  'ends_in_past',
  'bad_device',
  'needs_hourly',
  'home_read_only',
] as const;

export const alertTime = (date: number, locale: string) =>
  formatVnDayLabel(date, locale, { hour: 'numeric', minute: '2-digit' });

export const isModelAlert = (alert: Alert) =>
  alert.kind === 'usage_anomaly' || alert.kind === 'device_anomaly';

function alertFigure(key: string, value: unknown, alert: Alert, locale: string) {
  const number =
    typeof value === 'string' && value.trim() !== '' && key !== 'label' ? Number(value) : value;
  if (typeof number !== 'number' || !Number.isFinite(number)) return value;
  const share =
    alert.kind === 'device_anomaly' &&
    alert.payload.signal === 'denser' &&
    (key === 'value' || key === 'usual');
  return formatNumber(number, locale, { style: share ? 'percent' : 'decimal' });
}

export function alertCopy(
  alert: Alert,
  t: TFunction,
  locale: string,
  daily: boolean,
  bill?: { tier: number; periodStart: string } | null,
) {
  const { kind, payload, device } = alert;
  const signal = signalOf(alert);
  const key =
    kind === 'device_anomaly' ? `alerts.copy.device_anomaly.${signal}` : `alerts.copy.${kind}`;
  const timedAt =
    !daily && typeof payload.at === 'string' && Number.isFinite(Date.parse(payload.at));
  const timedStart =
    !daily && typeof payload.start === 'string' && Number.isFinite(Date.parse(payload.start));
  const currentCycle = bill && vnDayKey(alert.ts) >= bill.periodStart;
  const titleKey =
    kind === 'tier_near' && Number(payload.days) === 0
      ? currentCycle
        ? bill.tier >= Number(payload.tier_no)
          ? 'titleReached'
          : 'titleToday'
        : 'titleZero'
      : kind === 'tier_near' && Number(payload.days) === 1
        ? 'titleOne'
        : (kind === 'device_on' || kind === 'device_off') && timedAt
          ? 'titleTimed'
          : 'title';
  const timedBody =
    (kind === 'usage_anomaly' && timedStart) ||
    (kind === 'device_anomaly' && (signal === 'long_run' || signal === 'odd_hour') && timedAt);
  // Keep payload values in replacement data so they cannot become i18next control options.
  const replace = {
    ...Object.fromEntries(
      Object.entries(payload).map(([key, value]) => [key, alertFigure(key, value, alert, locale)]),
    ),
    device: device?.name ?? t('alerts.deviceFallback'),
    at: timedAt ? alertTime(Date.parse(payload.at as string), locale) : '',
    start: timedStart ? alertTime(Date.parse(payload.start as string), locale) : '',
    ...(kind === 'watch_hit'
      ? {
          direction: t(
            payload.op === 'gt' ? 'alerts.copy.watch_hit.above' : 'alerts.copy.watch_hit.below',
          ),
          unit: ['vnd', 'kwh', 'w'].some((v) => v === payload.unit)
            ? t(`alerts.copy.watch_hit.${String(payload.unit)}`)
            : '',
          repeatText: t(
            payload.repeat === true || payload.repeat === 'true'
              ? payload.op === 'gt'
                ? 'alerts.copy.watch_hit.repeatAbove'
                : 'alerts.copy.watch_hit.repeatBelow'
              : 'alerts.copy.watch_hit.once',
          ),
        }
      : {}),
  };
  const weather =
    kind === 'usage_anomaly' && Number(payload.weather_kwh) > 0
      ? t('alerts.copy.usage_anomaly.weather', { replace })
      : '';
  return {
    title: t(`${key}.${titleKey}`, { replace }),
    body: [t(`${key}.${timedBody ? 'bodyTimed' : 'body'}`, { replace }), weather]
      .filter(Boolean)
      .join(' '),
  };
}

export function groupAlerts(alerts: readonly Alert[]) {
  const days = new Map<string, { key: string; title: string; data: Alert[]; resolved: boolean }>();
  const ids = new Set<string>();
  for (const alert of alerts) {
    if (ids.has(alert.id)) continue;
    ids.add(alert.id);
    const title = vnDayKey(alert.ts);
    const resolved = alert.status === 'resolved';
    const key = `${title}-${resolved}`;
    const group = days.get(key) ?? { key, title, data: [], resolved };
    group.data.push(alert);
    days.set(key, group);
  }
  return [...days.values()]
    .sort((a, b) => Number(a.resolved) - Number(b.resolved) || b.title.localeCompare(a.title))
    .map((group) => ({ ...group, data: group.data.sort((a, b) => b.ts - a.ts) }));
}

export type WatchEnd = 'default' | 'cycle' | 'week' | 'month';

export function watchReading(watch: Watch, locale: string, price: number | null) {
  const figure = (value: number) => {
    const amount = formatFigure(value, watch.unit, locale);
    return watch.unit === 'kwh' && price !== null
      ? `${formatFigure(value * price, 'vnd', locale)} (≈ ${amount})`
      : amount;
  };
  const run = watch.metric.startsWith('device_') && watch.metric !== 'device_kwh_today';
  const reading = watch.lastValue;
  return {
    threshold: figure(watch.threshold),
    value: reading === null ? null : figure(reading),
    checkedAt: watch.lastCheckedAt ?? (reading === null ? null : (watch.createdAt ?? null)),
    progress:
      !run &&
      watch.status === 'active' &&
      watch.op === 'gt' &&
      watch.threshold > 0 &&
      reading !== null
        ? Math.max(0, Math.min(100, (reading / watch.threshold) * 100))
        : null,
  };
}

export function watchEndDate(end: WatchEnd, billingDay?: number, now = Date.now()) {
  if (end === 'default') return undefined;
  if (end !== 'cycle') return vnDayKey(now + (end === 'week' ? 7 : 30) * DAY_MS);
  if (billingDay === undefined) return undefined;
  const [year, month, day] = vnDayKey(now).split('-').map(Number);
  const nextCycleMonth = day >= billingDay ? month : month - 1;
  return new Date(Date.UTC(year, nextCycleMonth, billingDay - 1)).toISOString().slice(0, 10);
}

export function saveError(error: unknown, metric: WatchMetric, t: TFunction, locale: string) {
  if (error instanceof NetworkError) return t('errors.network');
  if (!(error instanceof ApiError)) return t('alerts.watch.errors.invalid');
  const code = SAVE_CODES.find((item) => item === errorCode(error));
  const body = error.body;
  const raw = body && typeof body === 'object' && 'value_now' in body ? body.value_now : null;
  const value =
    typeof raw === 'number' || (typeof raw === 'string' && raw.trim() !== '') ? Number(raw) : NaN;
  if (code === 'already_crossed' && !Number.isFinite(value))
    return t('alerts.watch.errors.invalid');
  return t(`alerts.watch.errors.${code ?? 'invalid'}`, {
    value: Number.isFinite(value) ? formatFigure(value, metricUnit[metric], locale) : '',
  });
}

export function cancelError(error: unknown, t: TFunction) {
  return t(errorCode(error) === 'home_read_only' ? 'alerts.watch.readOnly' : 'alerts.writeFailed');
}

export const signalOf = (alert: Alert) =>
  DEVICE_SIGNALS.find((signal) => signal === alert.payload.signal) ?? 'daily';

export const signalLabel = (alert: Alert, t: TFunction) =>
  t(`alerts.signal.${alert.kind === 'device_anomaly' ? signalOf(alert) : 'daily'}`);

/** A model alert's sentence is its whole title: a row names what it is about instead. */
export const rowTitle = (alert: Alert, title: string, t: TFunction) =>
  isModelAlert(alert) ? (alert.device?.name ?? t('alerts.wholeHome')) : title;

export const excessMoney = (alert: Alert, locale: string) => {
  const vnd = Number(alert.payload.excess_vnd);
  return vnd > 0 ? `+${formatNumber(Math.round(vnd), locale)} ₫` : undefined;
};

const watchPeriods: Record<string, 'day' | 'cycle' | 'hour' | 'run'> = {
  today_kwh: 'day',
  device_kwh_today: 'day',
  bill_vnd: 'cycle',
  bill_kwh: 'cycle',
  forecast_vnd: 'cycle',
  power_w: 'hour',
  sql: 'day',
  device_on: 'run',
  device_off: 'run',
  device_run_min: 'run',
  device_power_w: 'run',
};

export function watchSubtitle(item: Watch, locale: string, price: number | null, t: TFunction) {
  const value = watchReading(item, locale, price).threshold;
  const event = item.metric === 'device_on' || item.metric === 'device_off';
  return [
    event
      ? t(item.metric === 'device_on' ? 'alerts.device.on' : 'alerts.device.off')
      : t(`alerts.watch.condition.${item.op}`, { value }),
    item.repeat && watchPeriods[item.metric]
      ? t(`alerts.watch.repeat.${watchPeriods[item.metric]}`)
      : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

const homeAlertIcons = ['tier_near', 'usage_anomaly', 'standby_high', 'unexplained_load'];

export const alertIconType = (alert: Alert) =>
  alert.device?.type ?? (homeAlertIcons.includes(alert.kind) ? alert.kind : 'alert');
