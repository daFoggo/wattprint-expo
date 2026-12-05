'use client';
import { createProgress } from '@gluestack-ui/core/progress/creator';
import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import { tva, useStyleContext, withStyleContext } from '@gluestack-ui/utils/nativewind-utils';
import React from 'react';
import { View } from 'react-native';

const SCOPE = 'PROGRESS';
export const UIProgress = createProgress({
  Root: withStyleContext(View, SCOPE),
  FilledTrack: View,
});

const progressStyle = tva({
  base: 'bg-primary/20 relative overflow-hidden rounded-full',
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

const progressFilledTrackStyle = tva({
  base: 'bg-primary-strong  transition-all',
  variants: {
    orientation: {
      horizontal: 'h-full',
      vertical: 'w-full',
    },
  },
});

type IProgressProps = VariantProps<typeof progressStyle> & React.ComponentProps<typeof UIProgress>;
type IProgressFilledTrackProps = VariantProps<typeof progressFilledTrackStyle> &
  React.ComponentProps<typeof UIProgress.FilledTrack>;

const Progress = React.forwardRef<React.ComponentRef<typeof UIProgress>, IProgressProps>(
  function Progress({ className, orientation = 'horizontal', size = 'md', ...props }, ref) {
    return (
      <UIProgress
        ref={ref}
        {...props}
        className={progressStyle({ orientation, size, class: className })}
        context={{ orientation }}
        orientation={orientation}
      />
    );
  },
);

const ProgressFilledTrack = React.forwardRef<
  React.ComponentRef<typeof UIProgress.FilledTrack>,
  IProgressFilledTrackProps
>(function ProgressFilledTrack({ className, ...props }, ref) {
  const { orientation: parentOrientation } = useStyleContext(SCOPE);

  return (
    <UIProgress.FilledTrack
      ref={ref}
      className={progressFilledTrackStyle({
        orientation: parentOrientation,
        class: className,
      })}
      {...props}
    />
  );
});

export { Progress, ProgressFilledTrack };
