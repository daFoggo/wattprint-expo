import { View } from 'react-native';

import { Badge, BadgeText } from '@/components/ui/badge';
import { CheckIcon, Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';

export function PlanActionPick({
  title,
  subtitle,
  range,
  duration,
  selected,
  disabled,
  onPress,
}: {
  title: string;
  subtitle?: string;
  range: string;
  duration: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-12 flex-row items-center gap-3 rounded-3xl p-4 ${selected ? 'bg-primary/15' : 'bg-card'} ${disabled ? 'opacity-50' : ''}`}
    >
      <View className="min-w-0 flex-1 gap-2">
        <Text bold>{title}</Text>
        {subtitle ? (
          <Text size="sm" className="text-muted-foreground">
            {subtitle}
          </Text>
        ) : null}
        <View className="flex-row flex-wrap gap-2">
          <Badge variant={selected ? 'success' : 'secondary'}>
            <BadgeText>{range}</BadgeText>
          </Badge>
          <Badge variant="secondary">
            <BadgeText>{duration}</BadgeText>
          </Badge>
        </View>
      </View>
      <View
        className={`size-6 items-center justify-center rounded-full ${selected ? 'bg-primary-strong' : 'border-input border'}`}
      >
        {selected ? <Icon as={CheckIcon} size="sm" className="text-primary-foreground" /> : null}
      </View>
    </Pressable>
  );
}
