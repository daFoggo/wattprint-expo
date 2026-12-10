import type { TFunction } from 'i18next';

import { ApiError, NetworkError, errorCode } from '@/lib/errors';
import { formatNumber, formatVnDayLabel, vnDayKey } from '@/lib/format';

import { formatFigure, metricUnit, type Alert, type WatchMetric } from './schemas';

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

export function isVisibleAlert(alert: Alert, daily: boolean) {
  return (
    !daily ||
    (alert.kind !== 'standby_high' &&
      alert.kind !== 'unexplained_load' &&
      alert.kind !== 'device_high_power' &&
      alert.payload.unit !== 'w')
  );
}

function alertFigure(key: string, value: unknown, alert: Alert, locale: string) {
  const number =
    typeof value === 'string' && value.trim() !== '' && key !== 'label' ? Number(value) : value;
  if (typeof number !== 'number' || !Number.isFinite(number)) return value;
  const reading = key === 'value' || key === 'threshold';
  const whole =
    key.endsWith('_w') ||
    key === 'watts' ||
    key === 'price_per_kwh' ||
    key === 'excess_vnd' ||
    (reading &&
      (alert.kind === 'device_high_power' ||
        (alert.kind === 'watch_hit' && ['w', 'vnd'].includes(String(alert.payload.unit)))));
  const share =
    alert.kind === 'device_anomaly' &&
    alert.payload.signal === 'denser' &&
    (key === 'value' || key === 'usual');
  return formatNumber(number, locale, {
    style: share ? 'percent' : 'decimal',
    maximumFractionDigits: whole ? 0 : 2,
  });
}

export function alertCopy(alert: Alert, t: TFunction, locale: string, daily: boolean) {
  const { kind, payload, device } = alert;
  const signal = DEVICE_SIGNALS.find((item) => item === payload.signal) ?? 'daily';
  const key =
    kind === 'device_anomaly' ? `alerts.copy.device_anomaly.${signal}` : `alerts.copy.${kind}`;
  const timedAt =
    !daily && typeof payload.at === 'string' && Number.isFinite(Date.parse(payload.at));
  const timedStart =
    !daily && typeof payload.start === 'string' && Number.isFinite(Date.parse(payload.start));
  const titleKey =
    kind === 'tier_near' && Number(payload.days) === 0
      ? 'titleZero'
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
  const days = new Map<string, Alert[]>();
  const ids = new Set<string>();
  for (const alert of alerts) {
    if (ids.has(alert.id)) continue;
    ids.add(alert.id);
    const day = vnDayKey(alert.ts);
    const group = days.get(day) ?? [];
    group.push(alert);
    days.set(day, group);
  }
  return [...days]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([title, data]) => ({ title, data: data.sort((a, b) => b.ts - a.ts) }));
}

export type WatchEnd = 'cycle' | 'week' | 'month';

export function watchEndDate(end: WatchEnd, billingDay?: number, now = Date.now()) {
  if (end !== 'cycle') return vnDayKey(now + (end === 'week' ? 7 : 30) * 86_400_000);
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
