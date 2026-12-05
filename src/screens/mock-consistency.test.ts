import { QueryClient } from '@tanstack/react-query';

import { alertsKeys, alertsQuery } from '@/features/alerts/queries';
import { costOf } from '@/features/billing/bill-selectors';
import { currentBillQuery, pastBillsQuery } from '@/features/billing/queries';
import { deviceQuery, devicesQuery } from '@/features/devices/queries';
import { peersQuery, seriesQuery, standbyQuery } from '@/features/energy/queries';
import { homeQuery } from '@/features/household/queries';
import { planHistoryQuery, planKeys, planQuery, planRecordQuery } from '@/features/plan/queries';
import { ApiError } from '@/lib/errors';
import { useMockScenarioStore } from '@/stores/mock-scenario-store';

const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });

afterEach(() => {
  client.clear();
  useMockScenarioStore.getState().setScenario('normal');
});

test('meter, device and bill figures describe the same home and period', async () => {
  const [home, bill, devices, history, month, day] = await Promise.all([
    client.query(homeQuery()),
    client.query(currentBillQuery()),
    client.query(devicesQuery()),
    client.query(pastBillsQuery()),
    client.query(seriesQuery('month')),
    client.query(seriesQuery('day')),
  ]);

  expect(home?.name).toBe('Thảo Điền');
  expect(devices.reduce((sum, device) => sum + device.periodKwh, 0)).toBeCloseTo(bill.kwhToDate);
  expect(devices.reduce((sum, device) => sum + device.todayKwh, 0)).toBeCloseTo(day.totalKwh);
  expect(month.totalKwh).toBeCloseTo(bill.kwhToDate);
  expect(bill.costToDate).toBe(costOf(bill.kwhToDate, bill.tiers, bill.vatRate));
  expect(bill.forecastCost).toBe(costOf(bill.forecastKwh, bill.tiers, bill.vatRate));
  expect(bill.nextTier).toEqual({ index: bill.tier + 1, date: '2026-12-11' });
  expect(bill.costToDate).toBeGreaterThanOrEqual(800_000);
  expect(bill.costToDate).toBeLessThanOrEqual(880_000);
  expect(bill.forecastCost).toBeGreaterThanOrEqual(1_200_000);
  expect(bill.forecastCost).toBeLessThanOrEqual(1_400_000);
  expect(history).toHaveLength(6);
  expect(history.at(-1)?.cost).toBeGreaterThanOrEqual(1_175_000);
  expect(history.at(-1)?.cost).toBeLessThan(1_185_000);
});

test('alerts and plans reference known devices, and history records are individually accessible', async () => {
  const [devices, inbox, plan, history] = await Promise.all([
    client.query(devicesQuery()),
    client.query(alertsQuery()),
    client.query(planQuery()),
    client.query(planHistoryQuery()),
  ]);
  const ids = devices.map((device) => device.id);
  const references = [
    ...inbox.alerts,
    ...inbox.watches,
    ...plan.suggestions,
    ...(plan.running?.devices ?? []),
  ];
  for (const { deviceId } of references) {
    if (deviceId !== null) expect(ids).toContain(deviceId);
  }
  expect(plan.running).toMatchObject({ saved: 18_000, target: 41_000 });
  expect(client.getQueryData(planKeys.current())).toEqual(plan);
  expect(client.getQueryData(alertsKeys.list())).toEqual(inbox);
  expect(history.length).toBeGreaterThan(0);
  for (const summary of history) {
    const record = await client.query(planRecordQuery(summary.id));
    expect(record).toMatchObject(summary);
    expect(record.weeks.flatMap((week) => week.days).reduce((sum, day) => sum + day.saved, 0)).toBe(
      record.saved,
    );
  }
  await expect(client.query(planRecordQuery('unknown-id'))).rejects.toEqual(
    new ApiError(404, 'not_found', null),
  );
  await expect(client.query(deviceQuery('unknown-id'))).rejects.toEqual(
    new ApiError(404, 'not_found', null),
  );
});

test('daily strips device telemetry while preserving the daily totals', async () => {
  useMockScenarioStore.getState().setScenario('daily');
  const [home, devices] = await Promise.all([
    client.query(homeQuery()),
    client.query(devicesQuery()),
  ]);
  expect(home).toMatchObject({ detail: 'daily' });
  expect(devices.every(({ on, watts }) => on === null && watts === null)).toBe(true);
  const detail = await client.query(deviceQuery(devices[0].id));
  expect(detail).toMatchObject({ on: null, watts: null, power24h: [], cycles: [] });
  expect(detail.dailyKwh).toHaveLength(30);
  expect(detail.dailyKwh.reduce((sum, day) => sum + day.kwh, 0)).toBeCloseTo(detail.periodKwh);
  expect(detail.dailyKwh.find(({ date }) => date === '2026-12-05')?.kwh).toBe(detail.todayKwh);
});

test.each([
  ['noHome', null],
  ['viewer', { role: 'viewer', isDemo: true }],
] as const)('home reflects the %s scenario', async (scenario, expected) => {
  useMockScenarioStore.getState().setScenario(scenario);
  const home = await client.query(homeQuery());
  if (expected === null) expect(home).toBeNull();
  else expect(home).toMatchObject(expected);
});

test('empty is a resolved scenario without measurements, alerts or plan history', async () => {
  useMockScenarioStore.getState().setScenario('empty');
  const [home, bill, devices, energy, peers, standby, inbox, plan, history, bills] =
    await Promise.all([
      client.query(homeQuery()),
      client.query(currentBillQuery()),
      client.query(devicesQuery()),
      client.query(seriesQuery('day')),
      client.query(peersQuery()),
      client.query(standbyQuery()),
      client.query(alertsQuery()),
      client.query(planQuery()),
      client.query(planHistoryQuery()),
      client.query(pastBillsQuery()),
    ]);
  expect(home).not.toBeNull();
  expect(bill).toMatchObject({ kwhToDate: 0, costToDate: 0, missingData: true });
  expect(devices).toEqual([]);
  expect(energy).toEqual({ points: [], previous: [], totalKwh: 0, previousKwh: 0 });
  expect(peers.groupSize).toBe(0);
  expect(standby.daily).toEqual([]);
  expect(inbox).toEqual({ alerts: [], watches: [] });
  expect(plan).toEqual({ status: 'none', running: null, suggestions: [] });
  expect(history).toEqual([]);
  expect(bills).toEqual([]);
});
