// Shared by the devices and stats features (matches web features/energy/queries.ts).
// VND per kWh with VAT for a home without a tariff (about the 2025 tariff's average).
export const DEFAULT_VND_PER_KWH = 2_700;

/** VND per kWh of the current cycle: the bill so far split by total kWh, else the fallback rate. */
export function pricePerKwh(kwhValues: readonly number[], billAmount?: number | null): number {
  const total = kwhValues.reduce((sum, kwh) => sum + kwh, 0);
  return billAmount != null && total > 0 ? billAmount / total : DEFAULT_VND_PER_KWH;
}
