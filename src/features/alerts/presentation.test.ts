import { i18n } from '@/i18n';
import { ApiError, NetworkError } from '@/lib/errors';
import { alertCopy, groupAlerts, isVisibleAlert, saveError, watchEndDate } from './presentation';
import { alertKinds, type Alert } from './schemas';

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

it('keeps Vietnam days together across UTC midnight and deduplicates overlapping pages', () => {
  const sameDay = {
    ...title,
    id: 'second',
    status: 'resolved',
    ts: Date.parse('2026-12-11T01:00:00Z'),
  } satisfies Alert;
  const olderDay = { ...title, id: 'older', ts: Date.parse('2026-12-10T16:00:00Z') };
  expect(groupAlerts([olderDay, title, sameDay, title])).toEqual([
    { title: '2026-12-11', data: [sameDay, title] },
    { title: '2026-12-10', data: [olderDay] },
  ]);
  expect(watchEndDate('week', undefined, title.ts)).toBe('2026-12-18');
  expect(watchEndDate('cycle', 15, title.ts)).toBe('2026-12-14');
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

it('formats Vietnamese decimals, shares, money, and whole watts from API payloads', () => {
  const t = i18n.getFixedT('vi');
  const copy = (kind: Alert['kind'], payload: Alert['payload'] = payloads[kind]) =>
    alertCopy({ ...title, kind, payload }, t, 'vi', false);
  expect(copy('usage_anomaly').title).toContain('1,7 kWh');
  expect(copy('tier_near').body).toContain('2.732 đ');
  expect(copy('device_high_power').body).toContain('2.425 W');
  expect(
    copy('device_anomaly', { signal: 'odd_hour', at: title.payload.at, usual: '1.7' }).body,
  ).toContain('1,7%');
  expect(
    copy('device_anomaly', { signal: 'denser', value: '0.17', usual: 0.12, excess_vnd: 2732 }).body,
  ).toContain('17%');
});

it('keeps power readings out of the daily inbox', () => {
  const powerAlert = {
    ...title,
    kind: 'watch_hit',
    payload: { unit: 'w', threshold: 1200 },
  } as const;
  expect(isVisibleAlert(powerAlert, true)).toBe(false);
  expect(isVisibleAlert(powerAlert, false)).toBe(true);
  expect(isVisibleAlert(title, true)).toBe(true);
});
