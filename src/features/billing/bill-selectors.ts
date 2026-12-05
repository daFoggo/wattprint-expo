import type { Tier } from './schemas';

export function costOf(kwh: number, tiers: Tier[], vatRate: number): number {
  const subtotal = tiers.reduce((sum, tier) => {
    const used = Math.max(0, Math.min(kwh, tier.toKwh ?? kwh) - tier.fromKwh);
    return sum + used * tier.price;
  }, 0);
  return Math.round(subtotal * (1 + vatRate));
}

export function tierOf(kwh: number, tiers: Tier[]): number {
  return tiers.find((tier) => tier.toKwh === null || kwh < tier.toKwh)?.index ?? 1;
}

export function forecastKwh(kwhToDate: number, day: number, days: number): number {
  return day > 0 ? (kwhToDate * days) / day : 0;
}
