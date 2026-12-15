import type { ComponentRef, Ref } from 'react';
import { View } from 'react-native';

import { listRowBaseStyle } from '@/components/shared/list-group';
import { Pressable } from '@/components/ui/pressable';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';

export type SwitchRowProps = {
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  ref?: Ref<ComponentRef<typeof Pressable>>;
};

export function SwitchRow({
  title,
  subtitle,
  value,
  onValueChange,
  disabled,
  ref,
}: SwitchRowProps) {
  return (
    <Pressable
      ref={ref}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled: Boolean(disabled) }}
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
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
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Switch value={value} />
      </View>
    </Pressable>
  );
}
