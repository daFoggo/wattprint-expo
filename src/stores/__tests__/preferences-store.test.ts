import { storage, zustandStorage } from '@/lib/storage';
import { usePreferencesStore } from '@/stores/preferences-store';

describe('preferences store', () => {
  beforeEach(() => {
    storage.clearAll();
    usePreferencesStore.setState({
      theme: 'system',
      language: undefined,
      watchPushPrompt: undefined,
    });
  });

  it('defaults to system', () => expect(usePreferencesStore.getState().theme).toBe('system'));

  it('persists the chosen language', () => {
    usePreferencesStore.getState().setLanguage('vi');
    expect(JSON.parse(zustandStorage.getItem('preferences') as string).state.language).toBe('vi');
  });

  it('persists the watch push prompt choice and timestamp', () => {
    usePreferencesStore.getState().setWatchPushPrompt(1_700_000_000_000);
    expect(JSON.parse(zustandStorage.getItem('preferences') as string).state.watchPushPrompt).toBe(
      1_700_000_000_000,
    );

    usePreferencesStore.getState().setWatchPushPrompt('answered');
    expect(JSON.parse(zustandStorage.getItem('preferences') as string).state.watchPushPrompt).toBe(
      'answered',
    );
  });

  it('keeps the theme saved by the unversioned shape', async () => {
    storage.set('preferences', JSON.stringify({ state: { theme: 'dark' }, version: 0 }));
    await usePreferencesStore.persist.rehydrate();
    expect(usePreferencesStore.getState().theme).toBe('dark');
  });

  it('migrates version 1 preferences without dropping theme or language', async () => {
    storage.set(
      'preferences',
      JSON.stringify({ state: { theme: 'light', language: 'en' }, version: 1 }),
    );
    await usePreferencesStore.persist.rehydrate();
    expect(usePreferencesStore.getState().theme).toBe('light');
    expect(usePreferencesStore.getState().language).toBe('en');
    expect(usePreferencesStore.getState().watchPushPrompt).toBeUndefined();
  });

  it('persists theme to MMKV', () => {
    usePreferencesStore.getState().setTheme('dark');
    expect(JSON.parse(zustandStorage.getItem('preferences') as string).state.theme).toBe('dark');
  });

  it('falls back to current state when persisted values fail validation', async () => {
    storage.set(
      'preferences',
      JSON.stringify({ state: { theme: 'neon', language: 42 }, version: 2 }),
    );
    await usePreferencesStore.persist.rehydrate();
    expect(usePreferencesStore.getState().theme).toBe('system');
    expect(usePreferencesStore.getState().language).toBeUndefined();
  });
});
