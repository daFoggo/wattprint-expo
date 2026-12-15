import { nowMeasurements } from '@/features/energy/now-measurements';

const overview = { todayKwh: 4, watts: 300 };
const bill = { todayKwh: 5, todayAmount: 12_000 };

test('an hourly home reads the meter first, a daily home the bill first', () => {
  expect(nowMeasurements('hourly', overview, bill, []).usage).toBe(4);
  expect(nowMeasurements('daily', overview, bill, []).usage).toBe(5);
});

test('a zero bill is no reading for an hourly home', () => {
  const zero = { todayKwh: 0, todayAmount: 0 };
  expect(nowMeasurements('hourly', undefined, zero, undefined)).toEqual({
    usage: null,
    canShowMeasurements: false,
    cost: null,
  });
  expect(nowMeasurements('daily', undefined, zero, undefined).usage).toBe(0);
});

test('a device reading or live watts keep the screen up without a total', () => {
  expect(nowMeasurements('hourly', null, null, [{ todayKwh: 1 }]).canShowMeasurements).toBe(true);
  const live = { todayKwh: null, watts: 80 };
  expect(nowMeasurements('hourly', live, null, []).canShowMeasurements).toBe(true);
  expect(nowMeasurements('daily', live, null, []).canShowMeasurements).toBe(false);
});
