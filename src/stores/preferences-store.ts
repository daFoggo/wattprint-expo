import { z } from 'zod';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { SupportedLanguage } from '@/i18n';
import { zustandStorage } from '@/lib/storage';

export type ThemePreference = 'system' | 'light' | 'dark';

const persistedPreferencesSchema = z.object({
  theme: z.enum(['system', 'light', 'dark']).optional(),
  language: z.enum(['en', 'vi']).optional(),
  watchPushPrompt: z.union([z.number(), z.literal('answered')]).optional(),
});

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
      partialize: ({ theme, language, watchPushPrompt }) => ({ theme, language, watchPushPrompt }),
      // Earlier shapes omit language or the watch permission choice.
      migrate: (persisted) => persisted as PreferencesState,
      merge: (persisted, current) => {
        const parsed = persistedPreferencesSchema.safeParse(persisted);
        if (!parsed.success) return current;
        return {
          ...current,
          theme: parsed.data.theme ?? current.theme,
          language: parsed.data.language,
          watchPushPrompt: parsed.data.watchPushPrompt,
        };
      },
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);
