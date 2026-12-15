import type { ComponentProps, ReactNode } from 'react';
import { View } from 'react-native';

import { RoundIconButton } from '@/components/shared/round-icon-button';

// Same footprint as the bell and avatar in AppHeader: a 48 dp target around a 40 dp disc, so switching screens does not shift.
type Props = Omit<ComponentProps<typeof RoundIconButton>, 'children' | 'variant'> & {
  children: ReactNode;
};

export function HeaderButton({ children, ...props }: Props) {
  return (
    <RoundIconButton variant="ghost" {...props}>
      <View className="bg-card size-10 items-center justify-center rounded-full">{children}</View>
    </RoundIconButton>
  );
}
