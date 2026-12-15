import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';
import { useColorScheme } from 'react-native';
import { useCSSVariable } from 'uniwind';

import { asTokenString } from '@/lib/color';
import { buildNavTheme, resolveScheme } from '@/lib/nav-theme';
import { usePreferencesStore } from '@/stores/preferences-store';

// Navigation theme from the stored preference (not only the system scheme) and the design tokens.
export function useNavTheme(): Theme {
  const system = useColorScheme();
  const preference = usePreferencesStore((s) => s.theme);
  const [background, foreground, primary, card, border] = useCSSVariable([
    '--background',
    '--foreground',
    '--primary',
    '--card',
    '--border',
  ]);
  return buildNavTheme(
    resolveScheme(preference, system),
    {
      background: asTokenString(background),
      foreground: asTokenString(foreground),
      primary: asTokenString(primary),
      card: asTokenString(card),
      border: asTokenString(border),
    },
    { light: DefaultTheme, dark: DarkTheme },
  );
}
