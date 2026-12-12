import { tva } from '@gluestack-ui/utils/nativewind-utils';

export const actionsheetStyle = tva({ base: 'w-full h-full' });

export const actionsheetContentStyle = tva({
  base: 'absolute inset-x-0 bottom-0 max-h-[80%] items-center rounded-t-3xl bg-popover pt-2 pb-safe-offset-4 shadow-lg',
});

export const actionsheetItemStyle = tva({
  base: 'min-h-14 w-full flex-row items-center gap-4 rounded-2xl px-6 data-[disabled=true]:opacity-40 data-[active=true]:bg-accent',
});

export const actionsheetItemTextStyle = tva({
  base: 'text-foreground font-normal text-base',
  variants: {
    isTruncated: {
      true: '',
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
  },
});

export const actionsheetDragIndicatorStyle = tva({
  base: 'h-1 w-8 rounded-full bg-input',
});

export const actionsheetDragIndicatorWrapperStyle = tva({
  base: 'w-full items-center justify-center pt-1 pb-3',
});

export const actionsheetBackdropStyle = tva({
  base: 'absolute inset-0 bg-overlay/50',
});

export const actionsheetScrollViewStyle = tva({
  base: 'w-full h-auto',
});

export const actionsheetVirtualizedListStyle = tva({
  base: 'w-full h-auto',
});

export const actionsheetFlatListStyle = tva({
  base: 'w-full h-auto',
});

export const actionsheetSectionListStyle = tva({
  base: 'w-full h-auto',
});

export const actionsheetSectionHeaderTextStyle = tva({
  base: 'leading-5 font-semibold my-0 text-muted-foreground px-6 py-2 text-sm',
  variants: {
    isTruncated: {
      true: '',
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
    sub: {
      true: 'text-xs',
    },
    italic: {
      true: 'italic',
    },
  },
});

export const actionsheetIconStyle = tva({
  base: 'text-foreground fill-none h-6 w-6',
});
