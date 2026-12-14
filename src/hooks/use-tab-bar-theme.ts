import { useCSSVariable } from 'uniwind';

import { asTokenString } from '@/lib/nav-theme';
import { buildTabBarTheme } from '@/lib/tab-bar-theme';

// Tab bar colours from the design tokens (the native tab bar takes colour values, not classes).
export function useTabBarTheme() {
  const [card, muted, mutedForeground, primaryStrong] = useCSSVariable([
    '--card',
    '--muted',
    '--muted-foreground',
    '--primary-strong',
  ]);
  return buildTabBarTheme({
    card: asTokenString(card),
    muted: asTokenString(muted),
    mutedForeground: asTokenString(mutedForeground),
    primaryStrong: asTokenString(primaryStrong),
  });
}
