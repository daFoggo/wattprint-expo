import { i18n } from '@/i18n';
import en from '@/i18n/locales/en.json';
import vi from '@/i18n/locales/vi.json';

const keys = (obj: object, prefix = ''): string[] =>
  Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

test('en and vi have the same keys', () => {
  expect(keys(vi).sort()).toEqual(keys(en).sort());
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
