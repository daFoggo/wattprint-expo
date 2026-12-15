import type { TFunction } from 'i18next';

import { summarizeRetention } from '@/features/privacy/summary';

const t = ((key: string, values?: { days: number }) =>
  values ? `${key}:${values.days}` : key) as unknown as TFunction;
const level = (keep_days: number | null) =>
  ({ keep_days }) as Parameters<typeof summarizeRetention>[0][number];

test('shows the longest retention, and forever wins', () => {
  expect(summarizeRetention([], t)).toBe('privacy.kept.none');
  expect(summarizeRetention([level(30), level(365)], t)).toBe('privacy.kept.days:365');
  expect(summarizeRetention([level(30), level(null)], t)).toBe('privacy.kept.forever');
});
