import { storage, zustandStorage } from '@/lib/storage';

import { usePreferencesStore } from './preferences-store';

describe('preferences store', () => {
  beforeEach(() => {
    storage.clearAll();
    usePreferencesStore.setState({ theme: 'system', language: undefined });
  });

  it('defaults to system', () => expect(usePreferencesStore.getState().theme).toBe('system'));

  it('persists the chosen language', () => {
    usePreferencesStore.getState().setLanguage('vi');
    expect(JSON.parse(zustandStorage.getItem('preferences') as string).state.language).toBe('vi');
  });

  it('keeps the theme saved by the unversioned shape', async () => {
    storage.set('preferences', JSON.stringify({ state: { theme: 'dark' }, version: 0 }));
    await usePreferencesStore.persist.rehydrate();
    expect(usePreferencesStore.getState().theme).toBe('dark');
  });

  it('persists theme to MMKV', () => {
    usePreferencesStore.getState().setTheme('dark');
    expect(JSON.parse(zustandStorage.getItem('preferences') as string).state.theme).toBe('dark');
  });
});
