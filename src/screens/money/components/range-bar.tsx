import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { bandPosition } from '@/features/billing/forecast';

export type RangeBarProps = {
  low: number;
  expected: number;
  high: number;
  lowLabel: string;
  midLabel: string;
  highLabel: string;
  accessibilityLabel: string;
};

/**
 * Displays a forecast P10–P90 range track with the expected (P50) marker dot and three captions below.
 */
export function RangeBar({
  low,
  expected,
  high,
  lowLabel,
  midLabel,
  highLabel,
  accessibilityLabel,
}: RangeBarProps) {
  const position = bandPosition(expected, low, high);

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <View className="px-2">
        <View className="relative h-5 justify-center">
          <View className="bg-primary/25 h-2 w-full rounded-full" />
          <View
            testID="range-bar-marker"
            className="bg-primary-strong border-card absolute top-0.5 size-4 rounded-full border-2"
            style={{ left: `${position}%`, marginLeft: -8 }}
          />
        </View>
      </View>
      <View className="mt-1 flex-row items-center justify-between gap-2">
        <Text size="xs" className="text-muted-foreground tabular-nums">
          {lowLabel}
        </Text>
        <Text size="xs" className="text-foreground text-center font-medium">
          {midLabel}
        </Text>
        <Text size="xs" className="text-muted-foreground text-right tabular-nums">
          {highLabel}
        </Text>
      </View>
    </View>
  );
}
