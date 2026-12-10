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

export const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';

// Asia/Ho_Chi_Minh has no DST, so UTC+7 is exact.
const ICT_OFFSET_MS = 7 * 3_600_000;
const DAY_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

function toEpochMs(value: Date | number | string): number {
  if (typeof value === 'number') return value;
  if (value instanceof Date) return value.getTime();
  return Date.parse(value);
}

// Day key ("YYYY-MM-DD") in Asia/Ho_Chi_Minh.
export function vnDayKey(value: Date | number | string): string {
  if (typeof value === 'string' && DAY_KEY_RE.test(value)) return value;
  return new Date(toEpochMs(value) + ICT_OFFSET_MS).toISOString().slice(0, 10);
}

// Localised date label in Asia/Ho_Chi_Minh for a day key ("YYYY-MM-DD") or instant.
export function formatVnDayLabel(
  value: Date | number | string,
  locale: string,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'numeric' },
): string {
  const ms =
    typeof value === 'string' && DAY_KEY_RE.test(value)
      ? Date.parse(`${value}T00:00:00Z`) - ICT_OFFSET_MS
      : toEpochMs(value);
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: VN_TIMEZONE }).format(ms);
}
