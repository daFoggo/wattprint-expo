/** EVN tier palette order shared by `TierLadder` (CSS variables) and tier dots (Tailwind bg classes). */
export const TIER_COLOR_TOKENS = [
  '--primary',
  '--grid',
  '--warning',
  '--neutral',
  '--destructive',
] as const;

export const TIER_BG_CLASSES = [
  'bg-primary',
  'bg-grid',
  'bg-warning',
  'bg-neutral',
  'bg-destructive',
] as const;
