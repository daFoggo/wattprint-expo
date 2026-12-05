import { z } from 'zod';

import { costOf, forecastKwh, tierOf } from './bill-selectors';
import { currentBillSchema, pastBillSchema, tierSchema } from './schemas';

// Six-tier mock uses the historical fixture from 20261101_d7b3f9a2c6e4_initial_billing_module.py.
export const tiers = z
  .array(tierSchema)
  .length(6)
  .parse([
    { index: 1, fromKwh: 0, toKwh: 50, price: 1984 },
    { index: 2, fromKwh: 50, toKwh: 100, price: 2050 },
    { index: 3, fromKwh: 100, toKwh: 200, price: 2380 },
    { index: 4, fromKwh: 200, toKwh: 300, price: 2998 },
    { index: 5, fromKwh: 300, toKwh: 400, price: 3350 },
    { index: 6, fromKwh: 400, toKwh: null, price: 3460 },
  ]);

const periodStart = '2026-11-15';
const periodEnd = '2026-12-14';
const day = 21;
const days = 30;
const vatRate = 0.08;
const kwhToDate = 312;
const projectedKwh = forecastKwh(kwhToDate, day, days);
const tier = tierOf(kwhToDate, tiers);
const next = tiers.find(({ index }) => index === tier + 1);
const nextTier =
  next && next.fromKwh <= projectedKwh
    ? {
        index: next.index,
        date: new Date(
          Date.parse(periodStart) + (Math.ceil((next.fromKwh * day) / kwhToDate) - 1) * 86_400_000,
        )
          .toISOString()
          .slice(0, 10),
      }
    : null;

export const currentBill = currentBillSchema.parse({
  periodStart,
  periodEnd,
  day,
  days,
  kwhToDate,
  costToDate: costOf(kwhToDate, tiers, vatRate),
  forecastKwh: projectedKwh,
  forecastCost: costOf(projectedKwh, tiers, vatRate),
  forecastLow: costOf(projectedKwh * 0.95, tiers, vatRate),
  forecastHigh: costOf(projectedKwh * 1.05, tiers, vatRate),
  tier,
  nextTier,
  vatRate,
  previousSameDayCost: costOf(kwhToDate / 0.95, tiers, vatRate),
  missingData: false,
  tiers,
});

export const emptyBill = currentBillSchema.parse({
  ...currentBill,
  kwhToDate: 0,
  costToDate: 0,
  forecastKwh: 0,
  forecastCost: 0,
  forecastLow: 0,
  forecastHigh: 0,
  tier: 1,
  nextTier: null,
  previousSameDayCost: 0,
  missingData: true,
});

export const pastBills = z.array(pastBillSchema).parse(
  [365, 380, 412, 436, 419, 404.8].map((kwh, index) => ({
    periodStart: `2026-${String(index + 5).padStart(2, '0')}-15`,
    periodEnd: `2026-${String(index + 6).padStart(2, '0')}-14`,
    kwh,
    cost: costOf(kwh, tiers, vatRate),
  })),
);
