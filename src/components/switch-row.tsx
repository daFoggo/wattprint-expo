import type { ComponentRef, Ref } from 'react';
import { View } from 'react-native';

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
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Switch value={value} isDisabled={disabled} />
      </View>
    </Pressable>
  );
}
