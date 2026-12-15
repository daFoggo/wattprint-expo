import type { Theme } from 'expo-router';
import type { ColorValue } from 'react-native';

import { toCssColor } from '@/lib/color';

export type Scheme = 'light' | 'dark';
export type NavTokens = {
  background: string;
  foreground: string;
  primary: string;
  card: string;
  border: string;
};

export function resolveScheme(
  preference: 'system' | Scheme,
  system: Scheme | null | undefined,
): Scheme {
  if (preference !== 'system') return preference;
  return system === 'dark' ? 'dark' : 'light';
}

// `bases` are expo-router's DefaultTheme/DarkTheme (fonts, dark flag); injected so this stays pure.
export function buildNavTheme(
  scheme: Scheme,
  tokens: Partial<NavTokens>,
  bases: Record<Scheme, Theme>,
): Theme {
  const base = bases[scheme];
  const pick = (value: string | undefined, fallback: ColorValue): ColorValue =>
    value === undefined ? fallback : toCssColor(value);
  return {
    ...base,
    colors: {
      ...base.colors,
      background: pick(tokens.background, base.colors.background),
      text: pick(tokens.foreground, base.colors.text),
      primary: pick(tokens.primary, base.colors.primary),
      card: pick(tokens.card, base.colors.card),
      border: pick(tokens.border, base.colors.border),
    },
  };
}
