import { useTranslation } from 'react-i18next';

import { resolveLanguage, type SupportedLanguage } from '@/i18n';

export function useLocale(): SupportedLanguage {
  const { i18n } = useTranslation();
  return resolveLanguage([i18n.resolvedLanguage ?? null, i18n.language ?? null]);
}
