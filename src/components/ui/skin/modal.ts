import { tva } from '@gluestack-ui/utils/nativewind-utils';

export const modalStyle = tva({
  base: 'w-full h-full justify-center items-center',
  variants: {
    size: {
      xs: '',
      sm: '',
      md: '',
      lg: '',
      full: '',
    },
  },
});

export const modalBackdropStyle = tva({
  base: 'absolute left-0 top-0 right-0 bottom-0 bg-overlay/50',
});

export const modalContentStyle = tva({
  base: 'bg-popover rounded-[28px] overflow-hidden shadow-lg p-6 gap-4',
  parentVariants: {
    size: {
      xs: 'w-[60%] max-w-[320px]',
      sm: 'w-[70%] max-w-[320px]',
      md: 'w-[85%] max-w-[320px]',
      lg: 'w-[90%] max-w-[480px]',
      full: 'w-full',
    },
  },
});

export const modalBodyStyle = tva({
  base: 'my-0',
});

export const modalCloseButtonStyle = tva({
  base: 'z-10 min-h-12 min-w-12 items-center justify-center rounded-full data-[active=true]:bg-muted',
});

export const modalHeaderStyle = tva({
  base: 'justify-between items-center flex-row',
});

export const modalFooterStyle = tva({
  base: 'flex-row justify-end items-center gap-2',
});
