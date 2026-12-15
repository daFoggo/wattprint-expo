import { formatVnDayLabel } from '@/lib/format';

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

/** Formats a date range "15/10 – 14/11" in Vietnam timezone. */
export function formatCycleRange(start: string, end: string, locale: string): string {
  return `${formatVnDayLabel(start, locale)} – ${formatVnDayLabel(end, locale)}`;
}
