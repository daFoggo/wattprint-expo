import { tva } from '@gluestack-ui/utils/nativewind-utils';

export const progressStyle = tva({
  base: 'bg-muted relative overflow-hidden rounded-full',
  variants: {
    orientation: {
      horizontal: 'w-full',
      vertical: 'h-full justify-end',
    },
    size: { md: '', lg: '' },
  },
  compoundVariants: [
    { orientation: 'horizontal', size: 'md', class: 'h-2' },
    { orientation: 'horizontal', size: 'lg', class: 'h-3' },
    { orientation: 'vertical', size: 'md', class: 'w-2' },
    { orientation: 'vertical', size: 'lg', class: 'w-3' },
  ],
});

export const progressFilledTrackStyle = tva({
  base: 'bg-primary rounded-full transition-all',
  variants: {
    orientation: {
      horizontal: 'h-full',
      vertical: 'w-full',
    },
  },
});
