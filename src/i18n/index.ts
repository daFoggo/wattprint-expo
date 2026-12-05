import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { usePreferencesStore } from '@/stores/preferences-store';

import accountEn from './locales/areas/account.en.json';
import accountVi from './locales/areas/account.vi.json';
import alertsEn from './locales/areas/alerts.en.json';
import alertsVi from './locales/areas/alerts.vi.json';
import billEn from './locales/areas/bill.en.json';
import billVi from './locales/areas/bill.vi.json';
import devicesEn from './locales/areas/devices.en.json';
import devicesVi from './locales/areas/devices.vi.json';
import householdEn from './locales/areas/household.en.json';
import householdVi from './locales/areas/household.vi.json';
import mockEn from './locales/areas/mock.en.json';
import mockVi from './locales/areas/mock.vi.json';
import moneyEn from './locales/areas/money.en.json';
import moneyVi from './locales/areas/money.vi.json';
import noHomeEn from './locales/areas/noHome.en.json';
import noHomeVi from './locales/areas/noHome.vi.json';
import notifyEn from './locales/areas/notify.en.json';
import notifyVi from './locales/areas/notify.vi.json';
import nowEn from './locales/areas/now.en.json';
import nowVi from './locales/areas/now.vi.json';
import planEn from './locales/areas/plan.en.json';
import planVi from './locales/areas/plan.vi.json';
import privacyEn from './locales/areas/privacy.en.json';
import privacyVi from './locales/areas/privacy.vi.json';
import settingsHubEn from './locales/areas/settingsHub.en.json';
import settingsHubVi from './locales/areas/settingsHub.vi.json';
import statsEn from './locales/areas/stats.en.json';
import statsVi from './locales/areas/stats.vi.json';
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
        account: accountEn,
        alerts: alertsEn,
        bill: billEn,
        devices: devicesEn,
        household: householdEn,
        mock: mockEn,
        money: moneyEn,
        noHome: noHomeEn,
        notify: notifyEn,
        now: nowEn,
        plan: planEn,
        privacy: privacyEn,
        settingsHub: settingsHubEn,
        stats: statsEn,
        wappi: wappiEn,
      },
    },
    vi: {
      translation: {
        ...vi,
        account: accountVi,
        alerts: alertsVi,
        bill: billVi,
        devices: devicesVi,
        household: householdVi,
        mock: mockVi,
        money: moneyVi,
        noHome: noHomeVi,
        notify: notifyVi,
        now: nowVi,
        plan: planVi,
        privacy: privacyVi,
        settingsHub: settingsHubVi,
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
