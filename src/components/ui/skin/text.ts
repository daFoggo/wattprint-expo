import { tva } from '@gluestack-ui/utils/nativewind-utils';

export const textStyle = tva({
  base: 'text-foreground font-sans',
  variants: {
    isTruncated: {
      true: 'line-clamp-1',
    },
    bold: {
      true: 'font-bold',
    },
    underline: {
      true: 'underline',
    },
    strikeThrough: {
      true: 'line-through',
    },
    size: {
      '2xs': 'text-2xs',
      xs: 'text-xs',
      sm: 'text-sm',
      md: 'text-base',
      lg: 'text-lg',
      xl: 'text-xl',
      '2xl': 'text-2xl',
      '3xl': 'text-3xl',
      '4xl': 'text-4xl',
      '5xl': 'text-5xl',
      '6xl': 'text-6xl',
    },
    sub: {
      true: 'text-xs',
    },
    italic: {
      true: 'italic',
    },
  },
  // 700 belongs to headings and hero figures; emphasis in small text is 600.
  compoundVariants: [{ bold: true, size: ['2xs', 'xs', 'sm', 'md'], class: 'font-semibold' }],
});
