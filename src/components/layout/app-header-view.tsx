import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';

export type AppHeaderViewProps = {
  homeName: string;
  title?: string;
  trailing?: ReactNode;
};

export function AppHeaderView({ homeName, title, trailing }: AppHeaderViewProps) {
  const { top } = useSafeAreaInsets();

  return (
    <View className="bg-background px-4 pb-2" style={{ paddingTop: top }}>
      <View className="min-h-14 flex-row items-center justify-between gap-3">
        <Text size="md" numberOfLines={1} className="text-foreground flex-1 font-semibold">
          {homeName}
        </Text>
        {trailing ? <View className="flex-row items-center gap-2">{trailing}</View> : null}
      </View>
      {title ? (
        <Heading size="3xl" bold accessibilityRole="header">
          {title}
        </Heading>
      ) : null}
    </View>
  );
}
