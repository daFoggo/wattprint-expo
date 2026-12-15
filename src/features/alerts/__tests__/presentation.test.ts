import { i18n } from '@/i18n';
import { ApiError, NetworkError } from '@/lib/errors';
import {
  alertCopy,
  alertIconType,
  groupAlerts,
  saveError,
  watchEndDate,
  watchReading,
  watchSubtitle,
} from '@/features/alerts/presentation';
import { alertKinds, toWatch, watchReadSchema, type Alert } from '@/features/alerts/schemas';

const title = {
  id: 'test',
  kind: 'device_on',
  ts: Date.parse('2026-12-10T17:30:00Z'),
  status: 'open',
  severity: 'info',
  device: { id: 'device', name: 'Washer', type: 'washer' },
  payload: { at: '2026-12-10T17:30:00Z' },
  feedback: null,
} satisfies Alert;

it('renders the web timed copy and masks the time for daily access', () => {
  const t = i18n.getFixedT('en');
  expect(alertCopy(title, t, 'en', false).title).toMatch(/^Washer turned on at /);
  expect(alertCopy(title, t, 'en', true).title).toBe('Washer turned on');
});

it('keeps unresolved alerts first, groups Vietnam days and deduplicates pages', () => {
  const sameDay = {
    ...title,
    id: 'second',
    status: 'resolved',
    ts: Date.parse('2026-12-11T01:00:00Z'),
  } satisfies Alert;
  const olderDay = { ...title, id: 'older', ts: Date.parse('2026-12-10T16:00:00Z') };
  expect(groupAlerts([olderDay, title, sameDay, title])).toEqual([
    expect.objectContaining({ title: '2026-12-11', data: [title] }),
    expect.objectContaining({ title: '2026-12-10', data: [olderDay] }),
    expect.objectContaining({ title: '2026-12-11', data: [sameDay], resolved: true }),
  ]);
  expect(watchEndDate('default', undefined, title.ts)).toBeUndefined();
  expect(watchEndDate('week', undefined, title.ts)).toBe('2026-12-18');
  expect(watchEndDate('cycle', 15, title.ts)).toBe('2026-12-14');
});

it('distinguishes a projected tier today from a tier the bill has reached', () => {
  const t = i18n.getFixedT('en');
  const alert: Alert = {
    ...title,
    kind: 'tier_near',
    device: null,
    payload: { tier_no: 3, from_kwh: 200, price_per_kwh: 2380, days: 0 },
  };
  const copy = (tier?: number) =>
    alertCopy(
      alert,
      t,
      'en',
      false,
      tier === undefined ? undefined : { tier, periodStart: '2026-12-01' },
    ).title;
  expect(copy(2)).toBe('Tier 3 expected today');
  expect(copy(3)).toBe('This cycle has reached tier 3');
  expect(copy(4)).toBe('This cycle has reached tier 3');
  expect(copy()).toBe('Tier 3 threshold');
});

it.each([
  ['en', '812.4'],
  ['vi', '812,4'],
])('keeps decimal W in %s watch copy', (locale, threshold) => {
  const alert: Alert = {
    ...title,
    kind: 'watch_hit',
    payload: { label: 'Washer', op: 'gt', unit: 'w', threshold: 812.4, value: 900, repeat: true },
  };
  expect(alertCopy(alert, i18n.getFixedT(locale), locale, false).title).toContain(threshold);
});

it('reads the stable save error and returns its backend reading', () => {
  const t = i18n.getFixedT('en');
  const error = new ApiError(409, undefined, { code: 'already_crossed', value_now: '2.3' });
  expect(saveError(error, 'today_kwh', t, 'en')).toBe(
    'It is already 2.3 kWh, past this threshold. Pick another.',
  );
  expect(saveError(new NetworkError('offline'), 'today_kwh', t, 'en')).toBe(
    'No connection. Check your network and try again.',
  );
  expect(saveError(new Error('bad body'), 'today_kwh', t, 'en')).toBe(
    t('alerts.watch.errors.invalid', { value: '' }),
  );
});

const payloads = {
  longer_than_usual: { days: 3, usual_min: 15, recent_min: 30 },
  standby_high: { nights: 3, recent_w: 190.7, usual_w: 131.2 },
  tier_near: { tier_no: 2, days: 1, from_kwh: 50, price_per_kwh: '2732' },
  unexplained_load: { watts: 424.986, usual_w: 140.1, minutes: 30 },
  watch_hit: { label: 'Test', op: 'gt', threshold: 3.5, value: 4.2, unit: 'kwh', repeat: true },
  watch_broken: { label: 'Test' },
  device_on: title.payload,
  device_off: title.payload,
  device_long_run: { threshold: 30, value: 31 },
  device_high_power: { threshold: 2000, value: 2424.986 },
  usage_anomaly: {
    excess_kwh: '1.7',
    excess_vnd: '2732',
    start: title.payload.at,
    weather_kwh: 0.3,
  },
  device_anomaly: { signal: 'daily', value: 3.5, usual: 1.2, excess_vnd: '2732' },
} satisfies Record<Alert['kind'], Alert['payload']>;

describe.each(['en', 'vi'])('alert copy (%s)', (locale) => {
  const t = i18n.cloneInstance({ fallbackLng: false }).getFixedT(locale);
  it.each(alertKinds)('renders %s without fallback copy or missing replacements', (kind) => {
    for (const text of Object.values(
      alertCopy({ ...title, kind, payload: payloads[kind] }, t, locale, false),
    )) {
      expect(text).not.toMatch(/alerts\.copy\.|\{\{|NaN/);
      expect(text.trim()).not.toBe('');
    }
  });
});

it('formats Vietnamese decimals, shares, money, and watts from API payloads', () => {
  const t = i18n.getFixedT('vi');
  const copy = (kind: Alert['kind'], payload: Alert['payload'] = payloads[kind]) =>
    alertCopy({ ...title, kind, payload }, t, 'vi', false);
  expect(copy('usage_anomaly').title).toContain('1,7 kWh');
  expect(copy('tier_near').body).toContain('2.732 đ');
  expect(copy('device_high_power').body).toContain('2.424,986 W');
  expect(
    copy('device_anomaly', { signal: 'odd_hour', at: title.payload.at, usual: '1.7' }).body,
  ).toContain('1,7%');
  expect(
    copy('device_anomaly', { signal: 'denser', value: '0.17', usual: 0.12, excess_vnd: 2732 }).body,
  ).toContain('17%');
});

it('shows cost, progress and the creation date for a watch with no check time', () => {
  const created = '2026-12-10T17:30:00Z';
  const watch = toWatch(
    watchReadSchema.parse({
      id: '01234567-89ab-4def-a123-456789abcdef',
      label: 'Daily',
      metric: 'today_kwh',
      device_id: null,
      op: 'gt',
      threshold: '4',
      unit: 'kwh',
      status: 'active',
      repeat: true,
      last_value: '2',
      last_checked_at: null,
      fired_at: null,
      ends_at: created,
      created_at: created,
    }),
  );
  const reading = watchReading(watch, 'vi', 3_000);
  expect(reading.threshold).toMatch(/12\.000.*4 kWh/);
  expect(reading.value).toMatch(/6\.000.*2 kWh/);
  expect(reading.progress).toBe(50);
  expect(reading.checkedAt).toBe(Date.parse(created));
  expect(watchReading({ ...watch, op: 'lt' }, 'vi', null).progress).toBeNull();
});

it('describes a watch by its condition and how often it repeats', () => {
  const t = i18n.getFixedT('en');
  const watch = toWatch(
    watchReadSchema.parse({
      id: '01234567-89ab-4def-a123-456789abcdef',
      label: 'Washer',
      metric: 'device_on',
      op: 'gt',
      threshold: '0',
      unit: 'kwh',
      status: 'active',
      repeat: true,
      device_id: null,
      last_value: null,
      last_checked_at: null,
      fired_at: null,
      ends_at: '2026-12-10T17:30:00Z',
    }),
  );
  expect(watchSubtitle(watch, 'en', null, t)).toBe(
    `${t('alerts.device.on')} · ${t('alerts.watch.repeat.run')}`,
  );
  expect(watchSubtitle({ ...watch, repeat: false }, 'en', null, t)).toBe(t('alerts.device.on'));
});

it('picks the icon of the device, else of a home alert kind', () => {
  expect(alertIconType(title)).toBe('washer');
  expect(alertIconType({ ...title, device: null })).toBe('alert');
  expect(alertIconType({ ...title, device: null, kind: 'tier_near' })).toBe('tier_near');
});
