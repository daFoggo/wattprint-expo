import { formatVnDayLabel } from '@/lib/format';
import { DAY_MS } from '@/lib/time';

let relativeFormatter: { locale: string; formatter: Intl.RelativeTimeFormat } | undefined;

export function formatRelativeTime(iso: string, locale: string, now = Date.now()): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return iso;
  if (typeof Intl.RelativeTimeFormat !== 'function') {
    return formatVnDayLabel(ms, locale, {
      day: 'numeric',
      month: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }
  const days = (now - ms) / DAY_MS;
  if (days >= 7) {
    const sameYear =
      formatVnDayLabel(ms, locale, { year: 'numeric' }) ===
      formatVnDayLabel(now, locale, { year: 'numeric' });
    return formatVnDayLabel(ms, locale, {
      day: 'numeric',
      month: 'short',
      year: sameYear ? undefined : 'numeric',
    });
  }
  const diffSec = -Math.floor(Math.max(0, now - ms) / 1000);
  const abs = Math.abs(diffSec);
  if (relativeFormatter?.locale !== locale) {
    relativeFormatter = {
      locale,
      formatter: new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }),
    };
  }
  const rtf = relativeFormatter.formatter;
  if (abs < 60) return rtf.format(diffSec, 'second');
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute');
  if (abs < 86_400) return rtf.format(Math.round(diffSec / 3600), 'hour');
  return rtf.format(Math.ceil(diffSec / 86_400), 'day');
}
