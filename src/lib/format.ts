import { VN_OFFSET_MS, vnMidnight } from '@/lib/time';

const MAX_FORMATTERS = 64;
const numberFormatters = new Map<string, Intl.NumberFormat>();
const dateTimeFormatters = new Map<string, Intl.DateTimeFormat>();

function cached<T>(cache: Map<string, T>, key: string, build: () => T): T {
  const existing = cache.get(key);
  if (existing) return existing;
  if (cache.size >= MAX_FORMATTERS) {
    const first = cache.keys().next().value;
    if (first !== undefined) cache.delete(first);
  }
  const created = build();
  cache.set(key, created);
  return created;
}

function getNumberFormatter(locale: string, options?: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = options ? `${locale}:${JSON.stringify(options)}` : locale;
  return cached(numberFormatters, key, () => new Intl.NumberFormat(locale, options));
}

export function getDateTimeFormatter(
  locale: string,
  options?: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = options ? `${locale}:${JSON.stringify(options)}` : locale;
  return cached(dateTimeFormatters, key, () => new Intl.DateTimeFormat(locale, options));
}

// Shared by the devices and energy features (both format watts and kWh).
export function formatNumber(
  value: number,
  locale: string,
  options?: Intl.NumberFormatOptions,
): string {
  return getNumberFormatter(locale, options).format(value);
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

/** Formats a signed ratio as a whole percent (e.g. "+6%", "−4%"), never "−0%" or "+0%". */
export function formatSignedPercent(ratio: number, locale: string): string {
  const pct = Math.round(Math.abs(ratio) * 100);
  if (pct === 0) return '0%';
  const sign = ratio > 0 ? '+' : '−';
  return `${sign}${formatNumber(pct, locale)}%`;
}

/** Formats a signed VND amount with explicit + or − sign. */
export function formatSignedCurrency(amount: number, locale: string): string {
  const rounded = Math.round(amount);
  const formatted = formatCurrency(Math.abs(rounded), locale, 'VND');
  if (rounded === 0) return formatted;
  return `${rounded > 0 ? '+' : '−'}${formatted}`;
}

export const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';

const DAY_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

function toEpochMs(value: Date | number | string): number {
  if (typeof value === 'number') return value;
  if (value instanceof Date) return value.getTime();
  return Date.parse(value);
}

// Day key ("YYYY-MM-DD") in Asia/Ho_Chi_Minh.
export function vnDayKey(value: Date | number | string): string {
  if (typeof value === 'string' && DAY_KEY_RE.test(value)) return value;
  return new Date(toEpochMs(value) + VN_OFFSET_MS).toISOString().slice(0, 10);
}

// Localised date label in Asia/Ho_Chi_Minh for a day key ("YYYY-MM-DD") or instant.
export function formatVnDayLabel(
  value: Date | number | string,
  locale: string,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'numeric' },
): string {
  const ms =
    typeof value === 'string' && DAY_KEY_RE.test(value) ? vnMidnight(value) : toEpochMs(value);
  return getDateTimeFormatter(locale, { ...options, timeZone: VN_TIMEZONE }).format(ms);
}

/** Formats a timestamp (ms) as local Vietnam HH:mm. */
export function formatVnTime(timestampMs: number, locale: string): string {
  return getDateTimeFormatter(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: VN_TIMEZONE,
  }).format(timestampMs);
}
