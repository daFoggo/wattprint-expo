import type { ComponentProps } from 'react';

import { Pressable } from '@/components/ui/pressable';

type Props = Omit<ComponentProps<typeof Pressable>, 'accessibilityRole' | 'className'> & {
  accessibilityLabel: string;
  /** No circle behind the icon, for a header where it sits beside the avatar. */
  bare?: boolean;
};

// A flat 48 dp circle on the card surface (no border, no shadow), like the back and settings buttons in Sense.
export function RoundIconButton({ children, bare, ...props }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      className={`h-12 w-12 items-center justify-center rounded-full data-[active=true]:bg-muted ${bare ? '' : 'bg-card'}`}
      {...props}
    >
      {children}
    </Pressable>
  );
}
