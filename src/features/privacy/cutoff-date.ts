import { vnDayKey } from '@/lib/format';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidCutoffDate(value: string, now = Date.now()): boolean {
  if (!DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  if (parsed.toISOString().slice(0, 10) !== value) return false;
  return value <= vnDayKey(now);
}
