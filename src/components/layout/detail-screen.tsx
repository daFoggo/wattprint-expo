import type { ComponentProps, ReactNode } from 'react';
import { View } from 'react-native';

import { DetailHeader } from './detail-header';

export function DetailScreen({
  children,
  ...header
}: ComponentProps<typeof DetailHeader> & { children: ReactNode }) {
  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader {...header} />
      </View>
      {children}
    </View>
  );
}
