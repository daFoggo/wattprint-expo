import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HeaderButton } from '@/components/shared/header-button';
import { Heading } from '@/components/ui/heading';
import { ChevronLeftIcon, CloseIcon, Icon } from '@/components/ui/icon';

type Props = {
  onBack: () => void;
  backLabel: string;
  backIcon?: 'back' | 'close';
  title?: string;
  trailing?: ReactNode;
};

// A bar-less header for a detail screen: a round back button, an optional centred title and an optional trailing
// round button (the native header is hidden). `trailing` should be a 48 dp control so the title stays centred.
export function DetailHeader({ onBack, backLabel, backIcon = 'back', title, trailing }: Props) {
  const { top } = useSafeAreaInsets();
  return (
    <View
      testID="detail-header"
      className="min-h-14 flex-row items-center justify-between gap-3 pb-2"
      style={{ paddingTop: top }}
    >
      <HeaderButton accessibilityLabel={backLabel} onPress={onBack}>
        <Icon as={backIcon === 'close' ? CloseIcon : ChevronLeftIcon} size="xl" />
      </HeaderButton>
      {title ? (
        <Heading size="md" bold accessibilityRole="header" className="flex-1 text-center">
          {title}
        </Heading>
      ) : (
        <View className="flex-1" />
      )}
      {trailing ?? <View className="h-12 w-12" />}
    </View>
  );
}
