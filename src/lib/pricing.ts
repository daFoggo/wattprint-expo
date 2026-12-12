// Shared by the alerts, devices and stats features (matches web lib/price.ts).
// VND per kWh with VAT for a home without a tariff (about the 2025 tariff's average).
export const DEFAULT_VND_PER_KWH = 2_700;

type CycleBill = { amountTotal: number; kwh: number };

// VND per kWh (VAT included) of the running cycle: its money over its own kWh, never over a device sum, whose
// calendar-month window starts on the 1st and not on the billing cycle day. Null before the cycle has kWh.
export function cyclePrice(bill?: CycleBill | null): number | null {
  return bill && bill.kwh > 0 ? bill.amountTotal / bill.kwh : null;
}

// The cycle price, or the fallback rate when there is none yet.
export const pricePerKwh = (bill?: CycleBill | null): number =>
  cyclePrice(bill) ?? DEFAULT_VND_PER_KWH;

export function planTariff(
  bill:
    | {
        tiers: readonly { fromKwh: number; toKwh: number | null; price: number }[];
        vatRate: number;
      }
    | null
    | undefined,
  forecastKwh: number,
) {
  if (!bill?.tiers.length) return undefined;
  return {
    forecastKwh,
    tiers: bill.tiers.map(({ fromKwh, toKwh, price }) => ({
      from_kwh: fromKwh,
      to_kwh: toKwh,
      price_per_kwh: price,
    })),
    vat: bill.vatRate,
  };
}
