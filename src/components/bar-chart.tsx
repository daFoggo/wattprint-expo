import { View } from 'react-native';

import { Text } from '@/components/ui/text';

type Bar = {
  key: string;
  value: number;
  label?: string;
  projected?: boolean;
  current?: boolean;
  used?: number;
};

export function BarChart({
  bars,
  accessibilityLabel,
}: {
  bars: readonly Bar[];
  accessibilityLabel: string;
}) {
  const chartBars = bars.filter(({ value }) => Number.isFinite(value));
  const max = Math.max(0, ...chartBars.map(({ value }) => value));
  if (max === 0) return null;

  const showLabels = chartBars.some(({ label }) => label !== undefined);
  // A month of bars cannot afford the wide gap: it would leave hairlines.
  const gap = chartBars.length > 12 ? 'gap-0.5' : 'gap-2';
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <View className={`h-32 flex-row items-end ${gap}`}>
        {chartBars.map(({ key, value, projected, current, used }) => (
          <View
            key={key}
            testID={`bar-${key}`}
            className={`flex-1 ${chartBars.length > 12 ? 'rounded-sm' : 'rounded-lg'} ${
              projected
                ? 'border-primary-strong border-2 border-dashed'
                : current
                  ? 'bg-primary-strong'
                  : 'bg-muted'
            }`}
            style={{ height: `${(Math.max(0, value) / max) * 100}%` }}
          >
            {used !== undefined && value > 0 ? (
              <View
                testID={`used-${key}`}
                className="bg-primary-strong absolute inset-x-0 bottom-0 rounded-md"
                style={{ height: `${Math.min(1, Math.max(0, used) / value) * 100}%` }}
              />
            ) : null}
          </View>
        ))}
      </View>
      {showLabels ? (
        <View className={`mt-2 flex-row ${gap}`}>
          {chartBars.map(({ key, label, current }) => (
            <Text
              key={key}
              size="xs"
              bold={current}
              className={`flex-1 text-center ${current ? 'text-foreground' : 'text-muted-foreground'}`}
            >
              {label}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}
