import type { ReactNode } from 'react';
import { View } from 'react-native';

import { ChevronRightIcon, Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';

export function SettingsRow({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      className="min-h-12 flex-row items-center gap-3 rounded-2xl px-2 py-2 data-[active=true]:bg-accent"
      onPress={onPress}
    >
      <Text className="flex-1">{label}</Text>
      {children}
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Icon as={ChevronRightIcon} className="text-muted-foreground" />
      </View>
    </Pressable>
  );
}

export function SettingsSwitch({
  label,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      className="min-h-12 flex-row items-center justify-between gap-3 px-2"
      disabled={disabled}
      onPress={() => onChange(!value)}
    >
      <Text className="flex-1">{label}</Text>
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

export function SettingsError({ children }: { children: ReactNode }) {
  return (
    <Text selectable size="sm" className="text-destructive" accessibilityLiveRegion="polite">
      {children}
    </Text>
  );
}

export function SettingsStatus({ children }: { children: ReactNode }) {
  return (
    <Text size="sm" className="text-muted-foreground" accessibilityLiveRegion="polite">
      {children}
    </Text>
  );
}
