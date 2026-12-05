// Shared by the devices and energy features (both format watts and kWh).
export function formatNumber(
  value: number,
  locale: string,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(locale, options).format(value);
}

// The currency decides the fraction digits (VND none, USD two); do not override them here.
export function formatCurrency(value: number, locale: string, currency: string): string {
  return formatNumber(value, locale, { style: 'currency', currency });
}

export function formatMoneyShort(value: number, locale: string): string {
  const vi = /^vi(?:-|$)/i.test(locale);
  const rounded = Math.round(Math.abs(value));
  const sign = value < 0 ? -1 : 1;
  const thousands = Math.round(rounded / 1000);
  const unit = vi ? 'đ' : '₫';

  if (thousands >= 1000) {
    const millions = formatNumber((sign * rounded) / 1_000_000, locale, {
      maximumFractionDigits: 2,
    });
    return `${millions}${vi ? 'tr' : 'M'} ${unit}`;
  }

  if (rounded >= 1000) return `${formatNumber(sign * thousands, locale)}k ${unit}`;
  return `${formatNumber(sign * rounded, locale)} ${unit}`;
}
