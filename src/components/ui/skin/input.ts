import { tva } from '@gluestack-ui/utils/nativewind-utils';

export const inputStyle = tva({
  base: 'h-12 min-h-12 w-full flex-row items-center rounded-2xl border-2 border-transparent bg-secondary overflow-hidden data-[focus=true]:border-ring data-[invalid=true]:border-destructive data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-40 px-3.5 gap-2',
});

export const inputIconStyle = tva({
  base: 'justify-center items-center text-muted-foreground fill-none h-5 w-5',
});

export const inputSlotStyle = tva({
  base: 'justify-center items-center',
});

export const inputFieldStyle = tva({
  base: 'flex-1 font-sans text-foreground text-base py-1 h-12 -my-0.5',
});
