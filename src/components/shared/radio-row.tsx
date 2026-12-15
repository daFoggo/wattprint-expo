import type { ComponentRef, Ref } from 'react';
import { View } from 'react-native';

import { listRowBaseStyle } from '@/components/shared/list-group';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';

export type RadioRowProps = {
  title: string;
  subtitle?: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
  ref?: Ref<ComponentRef<typeof Pressable>>;
};

export function RadioRow({ title, subtitle, selected, disabled, onPress, ref }: RadioRowProps) {
  return (
    <Pressable
      ref={ref}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled: Boolean(disabled) }}
      onPress={onPress}
      className={listRowBaseStyle({
        size: 'tall',
        interactive: true,
        disabled: Boolean(disabled),
      })}
    >
      <View className="min-w-0 flex-1 gap-1">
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
