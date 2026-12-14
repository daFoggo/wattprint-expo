import { View } from 'react-native';

import { RoundIconButton } from '@/components/shared/round-icon-button';
import { AddIcon, Icon, RemoveIcon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

export function NumberStepper({
  value,
  label,
  step,
  decreaseLabel,
  increaseLabel,
  onChange,
}: {
  value: number;
  label: string;
  step: number;
  decreaseLabel: string;
  increaseLabel: string;
  onChange: (value: number) => void;
}) {
  const update = (next: number) => onChange(Math.max(0, Number(next.toFixed(6))));
  return (
    <View className="flex-row items-center justify-between gap-2">
      <RoundIconButton
        accessibilityLabel={decreaseLabel}
        disabled={value === 0}
        onPress={() => update(value - step)}
      >
        <Icon as={RemoveIcon} size="lg" />
      </RoundIconButton>
      <Text
        size="2xl"
        bold
        className="flex-1 text-center tabular-nums"
        accessibilityLiveRegion="polite"
      >
        {label}
      </Text>
      <RoundIconButton accessibilityLabel={increaseLabel} onPress={() => update(value + step)}>
        <Icon as={AddIcon} size="lg" />
      </RoundIconButton>
    </View>
  );
}
