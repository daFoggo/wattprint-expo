import { useMappingHelper } from '@shopify/flash-list';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';

import { RangeBands, type ChartRangeBand } from './range-bands';

export type { ChartRangeBand };

export type Bar = {
  key: string;
  value: number;
  label?: string;
  projected?: boolean;
  current?: boolean;
  muted?: boolean;
  used?: number;
};

export type BarChartProps = {
  bars: readonly Bar[];
  accessibilityLabel: string;
  variant?: 'default' | 'actual';
  /** Optional horizontal dashed reference line; non-selected bars exceeding it turn `warning`. */
  target?: number;
  /** Optional vertical shaded time ranges drawn behind the bars (e.g. away periods). */
  rangeBands?: readonly ChartRangeBand[];
};

export function BarChart({
  bars,
  accessibilityLabel,
  variant = 'default',
  target,
  rangeBands,
}: BarChartProps) {
  const { getMappingKey } = useMappingHelper();
  const chartBars = bars.filter(({ value }) => Number.isFinite(value));
  const barMax = Math.max(0, ...chartBars.map(({ value }) => value));
  if (barMax === 0) return null;

  const finiteTarget =
    target !== undefined && Number.isFinite(target) && target > 0 ? target : undefined;
  const max = finiteTarget !== undefined ? Math.max(barMax, finiteTarget) : barMax;

  const showLabels = chartBars.some(({ label }) => Boolean(label));
  const endpointsOnly = chartBars.length > 2 && chartBars.slice(1, -1).every(({ label }) => !label);
  const labelBars = endpointsOnly ? [chartBars[0], chartBars[chartBars.length - 1]] : chartBars;
  // A month of bars cannot afford the wide gap: it would leave hairlines.
  const gap = chartBars.length > 12 ? 'gap-1' : 'gap-2';
  const actualFill = variant === 'actual' ? 'bg-primary' : 'bg-muted';
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <View className={`relative h-32 flex-row items-end ${gap}`}>
        <RangeBands bands={rangeBands} layer="fill" />
        {chartBars.map(({ key, value, projected, current, muted, used }, index) => {
          const overTarget = !muted && finiteTarget !== undefined && value > finiteTarget;
          return (
            <View
              key={getMappingKey(key, index)}
              testID={`bar-${key}`}
              className={`flex-1 ${chartBars.length > 12 ? 'rounded-sm' : 'rounded-lg'} ${
                projected
                  ? 'border-primary-strong border-2 border-dashed'
                  : muted
                    ? 'bg-neutral/35'
                    : current
                      ? 'bg-primary-strong'
                      : overTarget
                        ? 'bg-warning'
                        : actualFill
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
          );
        })}
        {finiteTarget !== undefined ? (
          <View
            testID="bar-chart-target"
            pointerEvents="none"
            className="absolute inset-x-0 h-0.5 overflow-hidden"
            style={{
              bottom: `${(finiteTarget / max) * 100}%`,
              // At the very top the 2 dp rule would sit above the chart box.
              marginBottom: finiteTarget === max ? -2 : 0,
            }}
          >
            {/* Android draws borderStyle: 'dashed' only when all four borders carry width; clipping to h-0.5 keeps just the top rule. */}
            <View className="border-foreground/45 h-2 border-2 border-dashed" />
          </View>
        ) : null}
        <RangeBands bands={rangeBands} layer="label" />
      </View>
      {showLabels ? (
        <View className={`mt-2 flex-row ${gap}`}>
          {labelBars.map(({ key, label, current }, index) => (
            <Text
              key={getMappingKey(key, index)}
              size="xs"
              bold={current}
              numberOfLines={1}
              className={`flex-1 ${
                endpointsOnly ? (index === 0 ? 'text-left' : 'text-right') : 'text-center'
              } ${current ? 'text-foreground' : 'text-muted-foreground'}`}
            >
              {label}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}
