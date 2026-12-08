import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { usePreferencesStore } from '@/stores/preferences-store';

import noHomeEn from './locales/areas/noHome.en.json';
import noHomeVi from './locales/areas/noHome.vi.json';
import nowEn from './locales/areas/now.en.json';
import nowVi from './locales/areas/now.vi.json';
import privacyEn from './locales/areas/privacy.en.json';
import privacyVi from './locales/areas/privacy.vi.json';
import wappiEn from './locales/areas/wappi.en.json';
import wappiVi from './locales/areas/wappi.vi.json';
import en from './locales/en.json';
import vi from './locales/vi.json';

export const SUPPORTED_LANGUAGES = ['en', 'vi'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export function resolveLanguage(codes: readonly (string | null)[]): SupportedLanguage {
  for (const code of codes) {
    const match = SUPPORTED_LANGUAGES.find((l) => l === code);
    if (match) return match;
  }
  return 'en';
}

const deviceLanguages = getLocales().map((l) => l.languageCode);
// The stored choice wins over the device; resolveLanguage also drops a stored value we do not ship.
const chosen = (language: string | undefined) =>
  resolveLanguage([language ?? null, ...deviceLanguages]);

const i18n = createInstance();
void i18n.use(initReactI18next).init({
  resources: {
    en: {
      translation: {
        ...en,
        noHome: noHomeEn,
        now: nowEn,
        privacy: privacyEn,
        wappi: wappiEn,
      },
    },
    vi: {
      translation: {
        ...vi,
        noHome: noHomeVi,
        now: nowVi,
        privacy: privacyVi,
        wappi: wappiVi,
      },
    },
  },
  lng: chosen(usePreferencesStore.getState().language),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

usePreferencesStore.subscribe(({ language }) => {
  if (chosen(language) !== i18n.language) void i18n.changeLanguage(chosen(language));
});

export { i18n };
