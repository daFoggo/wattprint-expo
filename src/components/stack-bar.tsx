import { View } from 'react-native';

import { Text } from '@/components/ui/text';

export type Tone = 'primary-strong' | 'primary' | 'grid' | 'neutral';

const backgrounds = {
  'primary-strong': 'bg-primary-strong',
  primary: 'bg-primary',
  grid: 'bg-grid',
  neutral: 'bg-neutral',
} satisfies Record<Tone, string>;

type Segment = { key: string; value: number; tone: Tone };
type LegendItem = { key: string; label: string; value: string; tone: Tone };

export function StackBar({
  segments,
  accessibilityLabel,
}: {
  segments: readonly Segment[];
  accessibilityLabel: string;
}) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      className="h-2.5 flex-row gap-0.5 overflow-hidden rounded-full"
    >
      {segments
        .filter(({ value }) => Number.isFinite(value) && value > 0)
        .map(({ key, value, tone }) => (
          <View
            key={key}
            testID={`stack-segment-${key}`}
            className={backgrounds[tone]}
            style={{ flexBasis: 0, flexGrow: value }}
          />
        ))}
    </View>
  );
}

export function Legend({ items }: { items: readonly LegendItem[] }) {
  return (
    <View className="gap-2">
      {items.map(({ key, label, value, tone }) => (
        <View key={key} className="flex-row items-center gap-2">
          <View className={`size-2.5 rounded-sm ${backgrounds[tone]}`} />
          <Text size="sm" className="flex-1">
            {label}
          </Text>
          <Text size="sm" bold className="tabular-nums">
            {value}
          </Text>
        </View>
      ))}
    </View>
  );
}
