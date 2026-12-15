import { alertSources } from '@/features/alerts/sources';
import type { AlertSource } from '@/features/alerts/sources';
import {
  activeDeviceDays,
  deviceLevelTemplate,
  deviceLevels,
  previewCount,
  templatesFor,
  watchInput,
} from '@/features/alerts/templates';

it('offers daily device energy alone at daily access and computes from whole days', () => {
  const days = [
    { kwh: 2, peakW: 801.2, longestMin: 24 },
    { kwh: 4, peakW: 999.6, longestMin: 48 },
    { kwh: 9, peakW: 2450, longestMin: 96 },
  ];
  expect(deviceLevels(true)).toEqual(['device_kwh_today']);
  expect(deviceLevels(false)).toEqual(['device_run_min', 'device_power_w', 'device_kwh_today']);
  expect(deviceLevelTemplate('device_run_min', days, null).history).toEqual([24, 48]);
  expect(deviceLevelTemplate('device_power_w', days, null).history).toEqual([801, 1000]);
  expect(deviceLevelTemplate('device_kwh_today', days, null).history).toEqual([2, 4]);
  const daily = deviceLevelTemplate('device_kwh_today', days, 3000);
  expect(daily).toMatchObject({ unit: 'vnd', history: [6000, 12000] });
  expect(
    watchInput({
      template: daily,
      value: 6600,
      price: 3000,
      repeat: false,
      deviceId: 'd1',
      label: 'x',
    }),
  ).toMatchObject({ metric: 'device_kwh_today', threshold: 2.2, device_id: 'd1', repeat: true });
});

const source = (
  key: AlertSource['key'],
  unit: AlertSource['unit'],
  values: number[],
  now: number | null = null,
): AlertSource => ({
  key,
  metric: key === 'daily' ? 'today_kwh' : key === 'cycle' ? 'bill_vnd' : 'power_w',
  unit,
  data: values.map((value, i) => ({
    key: String(i),
    value,
    label: '',
    tick: '',
  })),
  now,
});

const SOURCES = [
  source('daily', 'vnd', [10_000, 20_000, 30_000, 40_000]),
  source('cycle', 'vnd', [300_000, 400_000]),
  source('power', 'w', [500, 1_500, 3_000]),
];

describe('templatesFor', () => {
  it('lists money, then devices, then the whole home', () => {
    expect(templatesFor(SOURCES, true).map((t) => t.key)).toEqual([
      'daily',
      'cycle',
      'device_run_min',
      'device_on',
      'device_off',
      'power',
    ]);
  });

  it('leaves the device group out when the home has no named device', () => {
    expect(templatesFor(SOURCES, false).map((t) => t.group)).not.toContain('device');
  });

  it('sets the daily alert in kWh when no price is known', () => {
    const [daily] = templatesFor([source('daily', 'kwh', [5, 8, 9])], false);
    expect(daily!.unit).toBe('kwh');
  });

  it('starts from the figure now when there is too little history', () => {
    const [cycle] = templatesFor([source('cycle', 'vnd', [400_000], 120_000)], false);
    expect(cycle!.start).toBe(120_000);
    expect(cycle!.step).toBe(1_000);
  });

  it('steps money by 1,000 ₫ from the figure now rounded to it, other units by 1', () => {
    const [cycle, power] = templatesFor(
      [source('cycle', 'vnd', [], 123_456), source('power', 'w', [], 812)],
      false,
    );
    expect(cycle).toMatchObject({ start: 123_000, step: 1_000 });
    expect(power).toMatchObject({ start: 812, step: 1 });
  });

  it('starts a run limit at 30 minutes in 15-minute steps', () => {
    const run = templatesFor(SOURCES, true).find((t) => t.key === 'device_run_min');
    expect(run).toMatchObject({ unit: 'min', start: 30, step: 15 });
  });
});

describe('previewCount', () => {
  it('counts the points above the threshold', () => {
    expect(previewCount([10, 50, 80], 40)).toBe(2);
  });

  it('says nothing with fewer than two points', () => {
    expect(previewCount([5], 1)).toBeNull();
  });
});

describe('watchInput', () => {
  const [daily] = templatesFor(SOURCES, false);
  const run = templatesFor(SOURCES, true).find((t) => t.key === 'device_run_min')!;

  it('saves a daily amount in ₫ as the kWh it buys', () => {
    expect(
      watchInput({
        template: daily!,
        value: 30_000,
        price: 3_000,
        repeat: false,
        deviceId: '',
        label: 'x',
      }),
    ).toEqual({ metric: 'today_kwh', op: 'gt', threshold: 10, label: 'x', repeat: false });
  });

  it('passes a kWh daily amount through when no price is known', () => {
    const [kwh] = templatesFor([source('daily', 'kwh', [5, 8, 9])], false);
    expect(
      watchInput({ template: kwh!, value: 8, price: 3_000, repeat: true, deviceId: '', label: 'x' })
        .threshold,
    ).toBe(8);
  });

  it('ties a device rule to its device and always repeats it', () => {
    expect(
      watchInput({
        template: run,
        value: 60,
        price: null,
        repeat: false,
        deviceId: 'd1',
        label: 'x',
      }),
    ).toMatchObject({ device_id: 'd1', repeat: true, threshold: 60 });
  });
});

it('counts the days a device ran in the last 7 Vietnam days, today included', () => {
  const now = Date.parse('2026-12-12T01:00:00Z'); // 08:00 on 12/12 in Vietnam
  const days = [
    { date: '2026-12-05', kwh: 1 }, // 8 days ago: outside
    { date: '2026-12-06', kwh: 1 }, // first day of the window
    { date: '2026-12-09', kwh: 0 }, // idle
    { date: '2026-12-12', kwh: 0.2 }, // today
    { date: '2026-12-13', kwh: 1 }, // tomorrow: outside
  ];
  expect(activeDeviceDays(days, now)).toBe(2);
});

it('previews and saves an above-threshold money alert with the same operator', () => {
  const sources = alertSources({ days: [], bills: [], power: [], price: 3000, locale: 'en' });
  const daily = templatesFor(sources, false).find((template) => template.key === 'daily')!;
  expect(previewCount([10, 20, 30], 10)).toBe(2);
  expect(
    watchInput({
      template: daily,
      value: 6000,
      price: 3000,
      repeat: false,
      deviceId: '',
      label: 'Daily',
    }),
  ).toMatchObject({ op: 'gt', threshold: 2 });
});
