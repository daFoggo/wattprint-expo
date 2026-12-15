import { tva } from '@gluestack-ui/utils/nativewind-utils';

// Visible default/sm buttons are 40 dp tall (`min-h-10`) per DESIGN.md; 4 dp vertical hitSlop
// brings their Android touch target to 48 dp. `lg` and `icon` are already 48 dp tall.
export const buttonHitSlop = {
  default: { top: 4, bottom: 4, left: 0, right: 0 },
  sm: { top: 4, bottom: 4, left: 0, right: 0 },
  lg: undefined,
  icon: undefined,
} as const;

export const buttonStyle = tva({
  base: 'rounded-full flex-row items-center justify-center data-[disabled=true]:opacity-40 data-[focus=true]:outline-2 data-[focus=true]:outline-offset-2 data-[focus=true]:outline-ring gap-2 h-fit',
  variants: {
    variant: {
      default: 'bg-primary-strong data-[active=true]:bg-primary-strong/90',
      destructive: 'bg-destructive data-[active=true]:bg-destructive/90',
      outline: 'border border-border bg-background data-[active=true]:bg-accent',
      secondary: 'bg-secondary data-[active=true]:bg-secondary/80',
      ghost: 'data-[active=true]:bg-accent',
      link: 'underline-offset-4 data-[active=true]:underline',
    },
    size: {
      default: 'min-h-10 px-5 py-2',
      sm: 'min-h-10 px-3 py-2',
      lg: 'min-h-12 px-8 py-2',
      icon: 'min-h-12 min-w-12',
    },
  },
});

export const buttonTextStyle = tva({
  base: 'font-sans font-semibold',
  parentVariants: {
    variant: {
      default: 'text-primary-foreground',
      destructive: 'text-destructive-foreground',
      outline: 'text-foreground data-[active=true]:text-accent-foreground',
      secondary: 'text-secondary-foreground',
      ghost: 'text-foreground',
      link: 'text-primary-strong data-[active=true]:underline',
    },
    size: {
      default: 'text-base',
      sm: 'text-xs',
      lg: 'text-base',
      icon: 'text-base',
    },
  },
});

export const buttonSpinnerStyle = tva({
  base: '',
  parentVariants: {
    size: {
      default: 'h-4 w-4',
      sm: 'h-3 w-3',
      lg: 'h-5 w-5',
      icon: 'h-4 w-4',
    },
  },
});

// ActivityIndicator takes its colour from the non-style `color` prop, so it needs an accent- class.
export const buttonSpinnerColorStyle = tva({
  base: '',
  parentVariants: {
    variant: {
      default: 'accent-primary-foreground',
      destructive: 'accent-destructive-foreground',
      outline: 'accent-foreground',
      secondary: 'accent-secondary-foreground',
      ghost: 'accent-foreground',
      link: 'accent-primary-strong',
    },
  },
});

export const buttonIconStyle = tva({
  base: 'fill-none pointer-events-none shrink-0',
  parentVariants: {
    variant: {
      default: 'text-primary-foreground',
      destructive: 'text-destructive-foreground',
      outline: 'text-foreground',
      secondary: 'text-secondary-foreground',
      ghost: 'text-foreground',
      link: 'text-primary-strong',
    },
    size: {
      default: 'h-4 w-4',
      sm: 'h-3 w-3',
      lg: 'h-5 w-5',
      icon: 'h-4 w-4',
    },
  },
});

export const buttonGroupStyle = tva({
  base: '',
  variants: {
    space: {
      xs: 'gap-1',
      sm: 'gap-2',
      md: 'gap-3',
      lg: 'gap-4',
      xl: 'gap-5',
      '2xl': 'gap-6',
      '3xl': 'gap-7',
      '4xl': 'gap-8',
    },
    isAttached: {
      true: 'gap-0',
    },
    flexDirection: {
      row: 'flex-row',
      column: 'flex-col',
      'row-reverse': 'flex-row-reverse',
      'column-reverse': 'flex-col-reverse',
    },
  },
});
