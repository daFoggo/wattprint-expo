import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { usePreferencesStore } from '@/stores/preferences-store';

import accountEn from './locales/areas/account.en.json';
import accountVi from './locales/areas/account.vi.json';
import alertsEn from './locales/areas/alerts.en.json';
import alertsVi from './locales/areas/alerts.vi.json';
import authEn from './locales/areas/auth.en.json';
import authVi from './locales/areas/auth.vi.json';
import devicesEn from './locales/areas/devices.en.json';
import devicesVi from './locales/areas/devices.vi.json';
import homeEn from './locales/areas/home.en.json';
import homeVi from './locales/areas/home.vi.json';
import moneyEn from './locales/areas/money.en.json';
import moneyVi from './locales/areas/money.vi.json';
import noHomeEn from './locales/areas/no-home.en.json';
import noHomeVi from './locales/areas/no-home.vi.json';
import notificationsEn from './locales/areas/notifications.en.json';
import notificationsVi from './locales/areas/notifications.vi.json';
import nowEn from './locales/areas/now.en.json';
import nowVi from './locales/areas/now.vi.json';
import planEn from './locales/areas/plan.en.json';
import planVi from './locales/areas/plan.vi.json';
import privacyEn from './locales/areas/privacy.en.json';
import privacyVi from './locales/areas/privacy.vi.json';
import settingsEn from './locales/areas/settings.en.json';
import settingsVi from './locales/areas/settings.vi.json';
import statsEn from './locales/areas/stats.en.json';
import statsVi from './locales/areas/stats.vi.json';
import wappiEn from './locales/areas/wappi.en.json';
import wappiVi from './locales/areas/wappi.vi.json';
import en from './locales/en.json';
import vi from './locales/vi.json';

export const SUPPORTED_LANGUAGES = ['en', 'vi'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];
// Each language is named in itself, so these labels are the same in both locales.
export const LANGUAGE_LABELS: Readonly<Record<SupportedLanguage, string>> = {
  en: 'English',
  vi: 'Tiếng Việt',
};

export function resolveLanguage(codes: readonly (string | null)[]): SupportedLanguage {
  for (const code of codes) {
    const match = SUPPORTED_LANGUAGES.find((l) => l === code);
    if (match) return match;
  }
  // The web defaults to Vietnamese; a device language we do not ship falls back to it too.
  return 'vi';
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
        account: accountEn,
        alerts: alertsEn,
        auth: authEn,
        devices: devicesEn,
        home: homeEn,
        money: moneyEn,
        noHome: noHomeEn,
        notifications: notificationsEn,
        now: nowEn,
        plan: planEn,
        privacy: privacyEn,
        settings: settingsEn,
        stats: statsEn,
        wappi: wappiEn,
      },
    },
    vi: {
      translation: {
        ...vi,
        account: accountVi,
        alerts: alertsVi,
        auth: authVi,
        devices: devicesVi,
        home: homeVi,
        money: moneyVi,
        noHome: noHomeVi,
        notifications: notificationsVi,
        now: nowVi,
        plan: planVi,
        privacy: privacyVi,
        settings: settingsVi,
        stats: statsVi,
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
