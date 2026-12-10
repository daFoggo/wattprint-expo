import { formatCurrency, formatNumber, formatVnDayLabel, VN_TIMEZONE } from '@/lib/format';

/** Formats a signed ratio as a whole percent (e.g. "+6%", "−4%"). */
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

/** Formats a billing cycle start date ("YYYY-MM-DD") as "MM/YYYY" for cycle titles. */
export function formatCycleMonth(isoDate: string): string {
  const [year, month] = isoDate.split('-');
  if (!year || !month) return isoDate;
  return `${Number(month)}/${year}`;
}

/** Formats a short month label for chart bars ("T10" in vi, "10" in en). */
export function formatBarMonth(isoDate: string, locale: string): string {
  const [, month] = isoDate.split('-');
  if (!month) return isoDate;
  const num = Number(month);
  return /^vi(?:-|$)/i.test(locale) ? `T${num}` : String(num);
}

/** Formats a timestamp (ms) as local Vietnam HH:mm for cached-offline banners. */
export function formatVnTime(timestampMs: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: VN_TIMEZONE,
  }).format(timestampMs);
}

/** Formats a date range "15/10 – 14/11" in Vietnam timezone. */
export function formatCycleRange(start: string, end: string, locale: string): string {
  return `${formatVnDayLabel(start, locale)} – ${formatVnDayLabel(end, locale)}`;
}
