'use client';
import React from 'react';
import { Switch as RNSwitch } from 'react-native';
import { createSwitch } from '@gluestack-ui/core/switch/creator';
import { withStyleContext } from '@gluestack-ui/utils/nativewind-utils';
import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';
import {
  switchStyle,
  switchThumbClassName,
  switchTrackOffClassName,
  switchTrackOnClassName,
} from '@/components/ui/skin/switch';

const UISwitch = createSwitch({
  Root: withStyleContext(RNSwitch),
});

type ISwitchProps = React.ComponentProps<typeof UISwitch> & VariantProps<typeof switchStyle>;
const Switch = React.forwardRef<React.ComponentRef<typeof UISwitch>, ISwitchProps>(function Switch(
  { className, size = 'md', ...props },
  ref,
) {
  return (
    <UISwitch
      ref={ref}
      trackColorOnClassName={switchTrackOnClassName}
      trackColorOffClassName={switchTrackOffClassName}
      thumbColorClassName={switchThumbClassName}
      {...props}
      className={switchStyle({ size, class: className })}
    />
  );
});

Switch.displayName = 'Switch';
export { Switch };
