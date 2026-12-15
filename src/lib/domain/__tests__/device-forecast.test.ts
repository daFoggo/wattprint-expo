import { forecastVersusUsual, forecastWeekTotals } from '@/lib/domain/device-forecast';

test('sums kWh and VND across forecast days, treating nulls as zero', () => {
  expect(
    forecastWeekTotals([
      { date: '2026-12-10', kwh: 2.5, kwhP10: null, kwhP90: null, amount: 7500 },
      { date: '2026-12-11', kwh: null, kwhP10: null, kwhP90: null, amount: null },
      { date: '2026-12-12', kwh: 1.5, kwhP10: null, kwhP90: null, amount: 4500 },
    ]),
  ).toEqual({ kwh: 4, amount: 12_000 });
});

test('compares forecast daily average against usual with a 5% deadband', () => {
  expect(forecastVersusUsual({ usualKwhDay: 0, forecastKwhDay: 5 })).toEqual({
    dir: 'same',
    pct: 0,
  });
  expect(forecastVersusUsual({ usualKwhDay: 10, forecastKwhDay: 10.4 })).toEqual({
    dir: 'same',
    pct: 4,
  });
  expect(forecastVersusUsual({ usualKwhDay: 10, forecastKwhDay: 12 })).toEqual({
    dir: 'up',
    pct: 20,
  });
  expect(forecastVersusUsual({ usualKwhDay: 10, forecastKwhDay: 8.5 })).toEqual({
    dir: 'down',
    pct: 15,
  });
});
