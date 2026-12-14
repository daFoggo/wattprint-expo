import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { RoundIconButton } from '@/components/shared/round-icon-button';
import { AddIcon, Icon, RemoveIcon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

export function NumberStepper({
  value,
  label,
  step,
  onChange,
}: {
  value: number;
  label: string;
  step: number;
  onChange: (value: number) => void;
}) {
  const { t } = useTranslation();
  const update = (next: number) => onChange(Math.max(0, Number(next.toFixed(6))));
  return (
    <View className="flex-row items-center justify-between gap-2">
      <RoundIconButton
        accessibilityLabel={t('alerts.add.decrease')}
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
      <RoundIconButton
        accessibilityLabel={t('alerts.add.increase')}
        onPress={() => update(value + step)}
      >
        <Icon as={AddIcon} size="lg" />
      </RoundIconButton>
    </View>
  );
}
