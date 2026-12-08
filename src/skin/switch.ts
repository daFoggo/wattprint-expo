import { tva } from '@gluestack-ui/utils/nativewind-utils';

export const switchTrackOnClassName = 'accent-primary-strong';
export const switchTrackOffClassName = 'accent-input';
export const switchThumbClassName = 'accent-switch-thumb';

export const switchStyle = tva({
  base: 'w-[52px] h-8 rounded-full data-[focus=true]:outline-2 data-[focus=true]:outline-offset-2 data-[focus=true]:outline-ring data-[disabled=true]:opacity-70 data-[invalid=true]:border-destructive data-[invalid=true]:rounded-full data-[invalid=true]:border-2',
  variants: {
    size: {
      sm: 'scale-[0.75]',
      md: '',
      lg: 'scale-[1.25]',
    },
  },
});
