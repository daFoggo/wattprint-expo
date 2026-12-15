import type { TFunction } from 'i18next';

import type { Outbound, Privacy } from './schemas';

export function countOutboundParties(rows: Outbound): number {
  return new Set(rows.map((row) => row.party)).size;
}

export function summarizeRetention(levels: Privacy['levels'], t: TFunction): string {
  if (levels.length === 0) return t('privacy.kept.none');
  if (levels.some((l) => l.keep_days === null)) return t('privacy.kept.forever');
  const maxDays = Math.max(...levels.map((l) => l.keep_days ?? 0));
  return t('privacy.kept.days', { days: maxDays });
}
