import settingsEn from './locales/areas/settings.en.json';
import settingsVi from './locales/areas/settings.vi.json';

import { usePreferencesStore } from '@/stores/preferences-store';

import { i18n, resolveLanguage } from './index';

describe('i18n', () => {
  it('resolves the first supported language, else en', () => {
    expect(resolveLanguage(['fr', 'vi'])).toBe('vi');
    expect(resolveLanguage([null, 'de'])).toBe('en');
  });

  it('follows the language chosen in preferences', () => {
    usePreferencesStore.getState().setLanguage('vi');
    expect(i18n.language).toBe('vi');
    usePreferencesStore.getState().setLanguage('en');
    expect(i18n.language).toBe('en');
  });

  it('translates vi and falls back to en for missing keys', () => {
    expect(i18n.t('settings.title', { lng: 'vi' })).toBe(settingsVi.title);
    i18n.addResource('en', 'translation', 'test.enOnly', 'only in en');
    expect(i18n.t('test.enOnly', { lng: 'vi' })).toBe('only in en');
    expect(i18n.t('settings.title', { lng: 'en' })).toBe(settingsEn.title);
  });
});
