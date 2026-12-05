import { costOf, forecastKwh, tierOf } from './bill-selectors';
import { tiers } from './mock-data';

test('prices usage progressively at tariff boundaries and applies VAT', () => {
  expect(costOf(0, tiers, 0.08)).toBe(0);
  expect(costOf(50, tiers, 0)).toBe(99_200);
  expect(costOf(400, tiers, 0)).toBe(1_074_500);
  expect(costOf(425, tiers, 0.08)).toBe(1_253_880);
});

test('identifies the next tier at exact thresholds, as the backend does', () => {
  expect([0, 49.9, 50, 399.9, 400, 425].map((kwh) => tierOf(kwh, tiers))).toEqual([
    1, 1, 2, 5, 6, 6,
  ]);
});

test('projects the same average usage across the remaining billing days', () => {
  expect(forecastKwh(312, 21, 30)).toBeCloseTo((312 * 30) / 21);
  expect(forecastKwh(0, 0, 30)).toBe(0);
});
