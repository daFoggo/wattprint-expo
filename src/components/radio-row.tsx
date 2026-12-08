import type { ComponentRef, Ref } from 'react';
import { View } from 'react-native';

import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';

export type RadioRowProps = {
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
  ref?: Ref<ComponentRef<typeof Pressable>>;
};

export function RadioRow({ title, subtitle, selected, onPress, ref }: RadioRowProps) {
  return (
    <Pressable
      ref={ref}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className="min-h-16 flex-row items-center gap-3 px-4 py-2 data-[active=true]:bg-accent"
    >
      <View className="min-w-0 flex-1 gap-0.5">
        <Text size="md" className="text-foreground font-semibold">
          {title}
        </Text>
        {subtitle ? (
          <Text size="sm" className="text-muted-foreground">
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View
        testID="radio-row-indicator"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className={
          selected
            ? 'bg-primary-strong h-6 w-6 items-center justify-center rounded-full'
            : 'border-input h-6 w-6 items-center justify-center rounded-full border-2'
        }
      >
        {selected ? <View className="bg-primary-foreground h-2 w-2 rounded-full" /> : null}
      </View>
    </Pressable>
  );
}
