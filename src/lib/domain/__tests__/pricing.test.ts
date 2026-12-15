import { DEFAULT_VND_PER_KWH, cyclePrice, pricePerKwh } from '@/lib/domain/pricing';

describe('cyclePrice', () => {
  test('is null before there is a bill with kWh', () => {
    expect(cyclePrice({ amountTotal: 600_000, kwh: 200 })).toBe(3_000);
    expect(cyclePrice({ amountTotal: 0, kwh: 0 })).toBeNull();
    expect(cyclePrice(null)).toBeNull();
  });
});

describe('pricePerKwh', () => {
  test('is the cycle’s money over the cycle’s kWh', () => {
    expect(pricePerKwh({ amountTotal: 1_000_000, kwh: 400 })).toBe(2_500);
  });

  test('falls back to the average tariff without a bill or with no kWh yet', () => {
    expect(pricePerKwh(null)).toBe(DEFAULT_VND_PER_KWH);
    expect(pricePerKwh(undefined)).toBe(DEFAULT_VND_PER_KWH);
    expect(pricePerKwh({ amountTotal: 0, kwh: 0 })).toBe(DEFAULT_VND_PER_KWH);
  });
});
