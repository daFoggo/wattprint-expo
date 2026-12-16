import { tva } from '@gluestack-ui/utils/nativewind-utils';

export const switchStyle = tva({
  base: 'w-[52px] h-8 rounded-full p-1',
  variants: {
    on: { true: 'bg-primary', false: 'bg-input' },
    disabled: { true: 'opacity-40', false: '' },
  },
});

export const switchThumbStyle = 'size-6 rounded-full bg-switch-thumb';
