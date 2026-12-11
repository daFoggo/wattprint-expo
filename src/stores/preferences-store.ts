import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { SupportedLanguage } from '@/i18n';
import { zustandStorage } from '@/lib/storage';

export type ThemePreference = 'system' | 'light' | 'dark';

type PreferencesState = {
  theme: ThemePreference;
  // undefined: follow the device language.
  language?: SupportedLanguage;
  watchPushPrompt?: number | 'answered';
  setTheme: (theme: ThemePreference) => void;
  setLanguage: (language: SupportedLanguage) => void;
  setWatchPushPrompt: (choice: number | 'answered') => void;
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'system',
      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => set({ language }),
      setWatchPushPrompt: (watchPushPrompt) => set({ watchPushPrompt }),
    }),
    {
      name: 'preferences',
      version: 2,
      // Earlier shapes omit language or the watch permission choice.
      migrate: (persisted) => persisted as PreferencesState,
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);
