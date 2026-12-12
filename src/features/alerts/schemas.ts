import { z } from 'zod';

export const alertKinds = [
  'longer_than_usual',
  'standby_high',
  'tier_near',
  'unexplained_load',
  'watch_hit',
  'watch_broken',
  'device_on',
  'device_off',
  'device_long_run',
  'device_high_power',
  'usage_anomaly',
  'device_anomaly',
] as const;

const verdictSchema = z.enum(['useful', 'not_anomaly']);
export type Verdict = z.infer<typeof verdictSchema>;
const timestamp = z.iso.datetime({ offset: true }).transform(Date.parse);
const kindSchema = z.enum(alertKinds);
const deviceSchema = z.object({ id: z.uuid(), name: z.string(), type: z.string() });

export const alertReadSchema = z.object({
  id: z.uuid(),
  kind: z.string(),
  severity: z.enum(['info', 'warning', 'critical']),
  status: z.enum(['open', 'acknowledged', 'resolved']),
  ts: timestamp,
  device: deviceSchema.nullable(),
  payload: z.record(z.string(), z.unknown()),
  feedback: verdictSchema.nullable().default(null),
});

export type Alert = Omit<z.infer<typeof alertReadSchema>, 'kind'> & {
  kind: z.infer<typeof kindSchema>;
};

export function toAlert(read: z.infer<typeof alertReadSchema>): Alert | null {
  const kind = kindSchema.safeParse(read.kind);
  return kind.success ? { ...read, kind: kind.data } : null;
}

const watchMetricSchema = z.enum([
  'bill_vnd',
  'bill_kwh',
  'forecast_vnd',
  'today_kwh',
  'power_w',
  'device_kwh_today',
  'device_on',
  'device_off',
  'device_run_min',
  'device_power_w',
]);
export type WatchMetric = z.infer<typeof watchMetricSchema>;

const watchOpSchema = z.enum(['gt', 'lt']);
export type WatchOp = z.infer<typeof watchOpSchema>;
const decimal = z
  .string()
  .regex(/^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i)
  .transform(Number)
  .pipe(z.number());

export const watchReadSchema = z.object({
  id: z.uuid(),
  label: z.string(),
  metric: z.string(),
  device_id: z.uuid().nullable(),
  op: watchOpSchema,
  threshold: decimal,
  unit: z.string(),
  status: z.enum(['active', 'fired', 'expired', 'cancelled', 'broken']),
  repeat: z.boolean(),
  last_value: decimal.nullable(),
  last_checked_at: timestamp.nullable(),
  fired_at: timestamp.nullable(),
  ends_at: timestamp,
  created_at: timestamp.optional(),
});

export function toWatch({
  device_id,
  last_value,
  last_checked_at,
  fired_at,
  ends_at,
  created_at,
  ...read
}: z.infer<typeof watchReadSchema>) {
  return {
    ...read,
    deviceId: device_id,
    lastValue: last_value,
    lastCheckedAt: last_checked_at,
    firedAt: fired_at,
    endsAt: ends_at,
    createdAt: created_at,
  };
}
export type Watch = ReturnType<typeof toWatch>;

export const isWatched = (watch: Watch) => watch.status === 'active' || watch.status === 'broken';

export const watchCreateSchema = z.strictObject({
  metric: watchMetricSchema,
  op: watchOpSchema,
  threshold: z.number(),
  label: z.string().trim().min(1).max(200),
  device_id: z.uuid().optional(),
  ends_on: z.iso.date().optional(),
  repeat: z.boolean(),
});
export type WatchCreate = z.infer<typeof watchCreateSchema>;

export const metricUnit: Record<WatchMetric, string> = {
  bill_vnd: 'vnd',
  bill_kwh: 'kwh',
  forecast_vnd: 'vnd',
  today_kwh: 'kwh',
  power_w: 'w',
  device_kwh_today: 'kwh',
  device_on: '',
  device_off: '',
  device_run_min: 'min',
  device_power_w: 'w',
};

export function formatFigure(value: number, unit: string, locale: string) {
  if (unit === 'vnd')
    return new Intl.NumberFormat(locale, { style: 'currency', currency: 'VND' }).format(value);
  if (unit === 'min')
    return new Intl.NumberFormat(locale, {
      style: 'unit',
      unit: 'minute',
      unitDisplay: 'long',
      maximumFractionDigits: 0,
    }).format(value);
  const number = new Intl.NumberFormat(locale, {
    maximumFractionDigits: unit === 'w' ? 0 : 2,
  }).format(value);
  const suffix = unit === 'kwh' ? 'kWh' : unit === 'w' ? 'W' : unit;
  return suffix ? `${number} ${suffix}` : number;
}
