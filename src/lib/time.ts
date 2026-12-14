export const HOUR_MS = 3_600_000;
export const DAY_MS = 24 * HOUR_MS;

// Asia/Ho_Chi_Minh has no DST, so UTC+7 is exact.
export const VN_OFFSET_MS = 7 * HOUR_MS;

/** The instant (ms) a Vietnam calendar day ("YYYY-MM-DD") or the Vietnam day holding `ms` began. */
export function vnMidnight(value: string | number): number {
  if (typeof value === 'string') return Date.parse(`${value}T00:00:00Z`) - VN_OFFSET_MS;
  return Math.floor((value + VN_OFFSET_MS) / DAY_MS) * DAY_MS - VN_OFFSET_MS;
}

/**
 * The same date a month earlier ("2026-11-01" -> "2026-10-01");
 * a day the month lacks becomes its last ("2026-03-31" -> "2026-02-28").
 */
export function monthBefore(date: string): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  const last = new Date(Date.UTC(y, m - 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 2, Math.min(d, last))).toISOString().slice(0, 10);
}
