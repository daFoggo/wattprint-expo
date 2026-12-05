import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { SupportedLanguage } from '@/i18n';
import { zustandStorage } from '@/lib/storage';

export type ThemePreference = 'system' | 'light' | 'dark';

type PreferencesState = {
  theme: ThemePreference;
  // undefined: follow the device language.
  language?: SupportedLanguage;
  setTheme: (theme: ThemePreference) => void;
  setLanguage: (language: SupportedLanguage) => void;
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'system',
      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => set({ language }),
    }),
    {
      name: 'preferences',
      version: 1,
      // 0 -> 1 added the optional `language`: the old shape is still valid.
      migrate: (persisted) => persisted as PreferencesState,
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);
