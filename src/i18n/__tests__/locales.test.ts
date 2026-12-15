import { i18n } from '@/i18n';
import en from '@/i18n/locales/en.json';
import vi from '@/i18n/locales/vi.json';

const keys = (obj: object, prefix = ''): string[] =>
  Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

const entries = (obj: object, prefix = ''): [string, string][] =>
  Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null
      ? entries(v, `${prefix}${k}.`)
      : [[`${prefix}${k}`, String(v)]],
  );

const placeholders = (text: string): string[] =>
  [...new Set([...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]))].sort();

// Intentional locale-specific placeholder differences (English "Tomorrow" omits {{days}}).
const ALLOWED_PLACEHOLDER_DIFFS = new Set(['alerts.copy.tier_near.titleOne']);

test('en and vi have the same keys, non-empty strings, and matching placeholders', () => {
  const enBundle = i18n.getResourceBundle('en', 'translation') as Record<string, unknown>;
  const viBundle = i18n.getResourceBundle('vi', 'translation') as Record<string, unknown>;
  const enMap = new Map(entries(enBundle));
  const viMap = new Map(entries(viBundle));

  expect([...viMap.keys()].sort()).toEqual([...enMap.keys()].sort());
  expect(keys(vi).sort()).toEqual(keys(en).sort());

  const empty: string[] = [];
  const mismatched: string[] = [];
  for (const [key, enVal] of enMap) {
    const viVal = viMap.get(key) ?? '';
    if (!enVal.trim()) empty.push(`en:${key}`);
    if (!viVal.trim()) empty.push(`vi:${key}`);
    if (ALLOWED_PLACEHOLDER_DIFFS.has(key)) continue;
    const enVars = placeholders(enVal);
    const viVars = placeholders(viVal);
    if (enVars.join(',') !== viVars.join(',')) {
      mismatched.push(`${key}: en=[${enVars.join(',')}] vi=[${viVars.join(',')}]`);
    }
  }
  expect(empty).toEqual([]);
  expect(mismatched).toEqual([]);
});

// Sentences that screens used to join by hand now nest the same keys, so the text must match.
test.each(['en', 'vi'])('%s composed sentences read as their parts', (lng) => {
  const t = i18n.getFixedT(lng);
  const kinds = 'phone';
  expect(t('auth.signIn.offline')).toBe(
    `${t('states.pausedTitle')}. ${t('states.pausedDescription')}`,
  );
  expect(t('privacy.deleteChats.body')).toBe(
    `${t('wappi.history.deleteAllBody')} ${t('privacy.deleteChats.sent')}`,
  );
  expect(t('wappi.privacy.blockedBody', { kinds })).toBe(
    `${t('wappi.privacy.blocked')} ${t('wappi.privacy.body', { kinds })}`,
  );
  expect(t('wappi.privacy.blockedBody', { kinds })).toContain(kinds);
});
