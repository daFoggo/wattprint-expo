import { QueryClient } from '@tanstack/react-query';

import { alertsKeys, alertsQuery } from '@/features/alerts/queries';
import { dailyDeviceDetails, dailyDevices, devices } from '@/features/devices/mock-data';
import { planHistoryQuery, planKeys, planQuery, planRecordQuery } from '@/features/plan/queries';
import { ApiError } from '@/lib/errors';
import { useMockScenarioStore } from '@/stores/mock-scenario-store';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));

const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });

afterEach(() => {
  client.clear();
  useMockScenarioStore.getState().setScenario('normal');
});

test('alerts and plans reference known devices, and history records are individually accessible', async () => {
  const [inbox, plan, history] = await Promise.all([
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
});

test('daily strips device telemetry while preserving the daily totals', async () => {
  expect(dailyDevices.every(({ on, watts }) => on === null && watts === null)).toBe(true);
  const detail = dailyDeviceDetails[0];
  expect(detail).toMatchObject({ on: null, watts: null, power24h: [], cycles: [] });
  expect(detail.dailyKwh).toHaveLength(30);
  expect(detail.dailyKwh.reduce((sum, day) => sum + day.kwh, 0)).toBeCloseTo(detail.periodKwh);
  expect(detail.dailyKwh.find(({ date }) => date === '2026-12-05')?.kwh).toBe(detail.todayKwh);
});

test('empty is a resolved scenario without alerts or plan history', async () => {
  useMockScenarioStore.getState().setScenario('empty');
  const [inbox, plan, history] = await Promise.all([
    client.query(alertsQuery()),
    client.query(planQuery()),
    client.query(planHistoryQuery()),
  ]);
  expect(inbox).toEqual({ alerts: [], watches: [] });
  expect(plan).toEqual({ status: 'none', running: null, suggestions: [] });
  expect(history).toEqual([]);
});
