import { tva } from '@gluestack-ui/utils/nativewind-utils';
import type { ComponentProps } from 'react';

import { Pressable } from '@/components/ui/pressable';

const roundIconButtonStyle = tva({
  base: 'h-12 w-12 items-center justify-center rounded-full data-[active=true]:bg-muted',
  variants: {
    variant: {
      default: 'bg-card',
      // Never '': tva reads it as unset and falls back to `default`.
      ghost: 'bg-transparent',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

type Props = Omit<ComponentProps<typeof Pressable>, 'accessibilityRole' | 'className'> & {
  accessibilityLabel: string;
  /** `ghost` drops the card circle behind the icon, e.g. beside the header avatar. */
  variant?: 'default' | 'ghost';
};

// A flat 48 dp circle on the card surface (no border, no shadow), like the back and settings buttons in Sense.
export function RoundIconButton({ children, variant = 'default', ...props }: Props) {
  return (
    <Pressable accessibilityRole="button" className={roundIconButtonStyle({ variant })} {...props}>
      {children}
    </Pressable>
  );
}
