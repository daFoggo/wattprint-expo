import { DEFAULT_VND_PER_KWH, pricePerKwh } from './pricing';

describe('pricePerKwh', () => {
  test('splits the bill total across total kWh', () => {
    expect(pricePerKwh([100, 150], 750_000)).toBe(3_000);
    expect(pricePerKwh([120, 80], 600_000)).toBe(3_000);
  });

  test('falls back to DEFAULT_VND_PER_KWH when bill is missing or total kWh is 0', () => {
    expect(DEFAULT_VND_PER_KWH).toBe(2_700);
    expect(pricePerKwh([100], null)).toBe(DEFAULT_VND_PER_KWH);
    expect(pricePerKwh([100], undefined)).toBe(DEFAULT_VND_PER_KWH);
    expect(pricePerKwh([0], 500_000)).toBe(DEFAULT_VND_PER_KWH);
    expect(pricePerKwh([], 500_000)).toBe(DEFAULT_VND_PER_KWH);
  });
});
