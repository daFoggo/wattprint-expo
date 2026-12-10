import { useMappingHelper } from '@shopify/flash-list';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';

export type Tone = 'primary-strong' | 'primary' | 'grid' | 'neutral' | 'warning';

const backgrounds = {
  'primary-strong': 'bg-primary-strong',
  primary: 'bg-primary',
  grid: 'bg-grid',
  neutral: 'bg-neutral',
  warning: 'bg-warning',
} satisfies Record<Tone, string>;

type Segment = { key: string; value: number; tone: Tone; label?: string; onPress?: () => void };
type LegendItem = { key: string; label: string; value: string; tone: Tone; onPress?: () => void };

export function StackBar({
  segments,
  accessibilityLabel,
}: {
  segments: readonly Segment[];
  accessibilityLabel: string;
}) {
  const interactive = segments.some(({ onPress }) => onPress !== undefined);
  return (
    <View
      accessible={!interactive}
      accessibilityRole={interactive ? undefined : 'image'}
      accessibilityLabel={accessibilityLabel}
      className={
        interactive
          ? 'flex-row items-center gap-0.5'
          : 'h-2.5 flex-row gap-0.5 overflow-hidden rounded-full'
      }
    >
      {segments
        .filter(({ value }) => Number.isFinite(value) && value > 0)
        .map(({ key, value, tone, label, onPress }, index, visible) => {
          const weight = { flexBasis: 0, flexGrow: value } as const;
          if (onPress) {
            const corners = `${index === 0 ? 'rounded-l-full' : ''} ${index === visible.length - 1 ? 'rounded-r-full' : ''}`;
            return (
              <Pressable
                key={key}
                testID={`stack-segment-${key}`}
                accessibilityRole="button"
                accessibilityLabel={label}
                onPress={onPress}
                style={weight}
                className="min-h-12 justify-center"
              >
                <View className={`h-2.5 ${corners} ${backgrounds[tone]}`} />
              </Pressable>
            );
          }
          return (
            <View
              key={key}
              testID={`stack-segment-${key}`}
              className={backgrounds[tone]}
              style={weight}
            />
          );
        })}
    </View>
  );
}

export function Legend({ items }: { items: readonly LegendItem[] }) {
  const { getMappingKey } = useMappingHelper();
  return (
    <View className="gap-2">
      {items.map(({ key, label, value, tone, onPress }, index) => {
        const content = (
          <>
            <View className={`size-2.5 rounded-sm ${backgrounds[tone]}`} />
            <Text size="sm" className="flex-1">
              {label}
            </Text>
            <Text size="sm" bold className="tabular-nums">
              {value}
            </Text>
          </>
        );
        return onPress ? (
          <Pressable
            key={getMappingKey(key, index)}
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={onPress}
            className="min-h-12 flex-row items-center gap-2"
          >
            {content}
          </Pressable>
        ) : (
          <View key={getMappingKey(key, index)} className="flex-row items-center gap-2">
            {content}
          </View>
        );
      })}
    </View>
  );
}
