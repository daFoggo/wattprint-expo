'use client';
import { createProgress } from '@gluestack-ui/core/progress/creator';
import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import { useStyleContext, withStyleContext } from '@gluestack-ui/utils/nativewind-utils';
import React from 'react';
import { View } from 'react-native';
import { progressFilledTrackStyle, progressStyle } from '@/components/ui/skin/progress';

const SCOPE = 'PROGRESS';
export const UIProgress = createProgress({
  Root: withStyleContext(View, SCOPE),
  FilledTrack: View,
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
