import { tva } from '@gluestack-ui/utils/nativewind-utils';

export const badgeStyle = tva({
  base: 'flex-row items-center justify-center rounded-full px-2.5 py-0.5',
  variants: {
    variant: {
      default: 'bg-primary-strong',
      secondary: 'bg-secondary',
      destructive: 'bg-destructive',
      outline: 'border border-border bg-transparent',
      success: 'bg-primary/15',
      warning: 'bg-warning/15',
    },
  },
});

export const badgeTextStyle = tva({
  base: 'font-sans text-xs font-medium tracking-normal uppercase',
  parentVariants: {
    variant: {
      default: 'text-primary-foreground',
      secondary: 'text-secondary-foreground',
      destructive: 'text-destructive-foreground',
      outline: 'text-foreground',
      success: 'text-primary-strong',
      warning: 'text-warning',
    },
  },
});

export const badgeIconStyle = tva({
  base: 'fill-none h-3 w-3 pointer-events-none',
  parentVariants: {
    variant: {
      default: 'text-primary-foreground',
      secondary: 'text-secondary-foreground',
      destructive: 'text-destructive-foreground',
      outline: 'text-foreground',
      success: 'text-primary-strong',
      warning: 'text-warning',
    },
  },
});
