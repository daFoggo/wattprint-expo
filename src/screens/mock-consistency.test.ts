import { dailyDeviceDetails, dailyDevices } from '@/features/devices/mock-data';

test('daily strips device telemetry while preserving the daily totals', async () => {
  expect(dailyDevices.every(({ on, watts }) => on === null && watts === null)).toBe(true);
  const detail = dailyDeviceDetails[0];
  expect(detail).toMatchObject({ on: null, watts: null, power24h: [], cycles: [] });
  expect(detail.dailyKwh).toHaveLength(30);
  expect(detail.dailyKwh.reduce((sum, day) => sum + day.kwh, 0)).toBeCloseTo(detail.periodKwh);
  expect(detail.dailyKwh.find(({ date }) => date === '2026-12-05')?.kwh).toBe(detail.todayKwh);
});
