import { tva } from '@gluestack-ui/utils/nativewind-utils';

export const pressableStyle = tva({
  base: 'data-[disabled=true]:opacity-40 data-[focus=true]:outline-2 data-[focus=true]:outline-offset-2 data-[focus=true]:outline-ring',
});
