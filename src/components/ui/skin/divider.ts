import { tva } from '@gluestack-ui/utils/nativewind-utils';

export const dividerStyle = tva({
  base: 'bg-border',
  variants: {
    orientation: {
      vertical: 'w-px h-full',
      horizontal: 'h-px w-auto',
    },
  },
});
