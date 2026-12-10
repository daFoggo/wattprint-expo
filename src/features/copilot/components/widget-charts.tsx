import { useMappingHelper } from '@shopify/flash-list';
import { ScrollView, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useCSSVariable } from 'uniwind';

import { BarChart } from '@/components/bar-chart';
import { LineChart } from '@/components/line-chart';
import { Legend, type Tone } from '@/components/stack-bar';
import { Text } from '@/components/ui/text';
import type { Widget } from '@/features/copilot/schemas';
import { toCssColor } from '@/lib/nav-theme';

const asColor = (token: string | number | undefined) =>
  typeof token === 'string' ? toCssColor(token) : undefined;

const donutTones: Tone[] = ['primary-strong', 'primary', 'grid', 'neutral', 'warning'];
const donutTokens = donutTones.map((tone) => `--${tone}`);
export type DonutItem = { key: string; label: string; value: string; amount: number; tone?: Tone };

export function Donut({ items, label }: { items: DonutItem[]; label: string }) {
  const { getMappingKey } = useMappingHelper();
  const colors = useCSSVariable(donutTokens).map(asColor);
  const slices = items.map((item, index) => ({
    ...item,
    tone: item.tone ?? donutTones[index],
  }));
  const total = slices.reduce((sum, { amount }) => sum + amount, 0);
  const circumference = 2 * Math.PI * 36;

  return (
    <View className="gap-2">
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={label}
        className="items-center"
      >
        <Svg width={136} height={136} viewBox="0 0 100 100">
          {slices.map(({ key, amount, tone }, index) => {
            if (total === 0 || amount === 0) return null;
            const start = slices.slice(0, index).reduce((sum, row) => sum + row.amount, 0);
            return (
              <Circle
                key={getMappingKey(key, index)}
                cx={50}
                cy={50}
                r={36}
                fill="none"
                stroke={colors[donutTones.indexOf(tone)]}
                strokeWidth={16}
                strokeDasharray={[(amount / total) * circumference, circumference]}
                strokeDashoffset={(-start / total) * circumference}
                transform="rotate(-90 50 50)"
              />
            );
          })}
        </Svg>
      </View>
      <Legend items={slices} />
    </View>
  );
}

export function QueryChart({
  widget,
  label,
  locale,
}: {
  widget: Extract<Widget, { kind: 'chart' }>;
  label: string;
  locale: string;
}) {
  const { getMappingKey } = useMappingHelper();
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const title = widget.title ?? label;
  const format = (value: number, unit: string | null) =>
    [number.format(value), unit].filter(Boolean).join(' ');
  const labels =
    widget.labels.length > 1
      ? [widget.labels[0], widget.labels[widget.labels.length - 1]]
      : widget.labels;
  const series = widget.series;
  const first = series[0];
  let chart;
  if (
    widget.type === 'table' ||
    !first ||
    (widget.type === 'donut' && first.values.length > donutTones.length) ||
    series.some((row) => row.values.length === 0 || row.values.some((value) => value === null))
  ) {
    chart = (
      <ScrollView horizontal keyboardShouldPersistTaps="handled">
        <View>
          <View className="flex-row border-b border-border">
            {widget.columns.map((name, index) => (
              <Text key={getMappingKey(index, index)} bold className="w-32 p-2">
                {name}
              </Text>
            ))}
          </View>
          {widget.rows.map((row, index) => (
            <View key={getMappingKey(index, index)} className="flex-row border-b border-border">
              {row.map((value, cell) => (
                <Text key={getMappingKey(cell, cell)} className="w-32 p-2">
                  {typeof value === 'number' ? number.format(value) : value}
                </Text>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    );
  } else if (
    widget.type === 'donut' &&
    series.length === 1 &&
    first.values.every((value) => value !== null && value >= 0)
  ) {
    chart = (
      <Donut
        label={title}
        items={first.values.flatMap((value, index) =>
          value === null
            ? []
            : [
                {
                  key: String(index),
                  label: widget.labels[index] ?? String(index + 1),
                  value: format(value, first.unit),
                  amount: value,
                },
              ],
        )}
      />
    );
  } else if (widget.type === 'kpi') {
    chart = series.map((row, index) => (
      <Text key={getMappingKey(index, index)} size="lg" bold>
        {row.label}{' '}
        {row.values.map((value) => (value === null ? '' : format(value, row.unit))).join(' · ')}
      </Text>
    ));
  } else if (
    widget.type === 'bar' &&
    series.length === 1 &&
    first.values.every((value) => value !== null && value >= 0)
  ) {
    const mean =
      first.values.reduce<number>((sum, value) => sum + (value ?? 0), 0) / first.values.length;
    chart = (
      <BarChart
        accessibilityLabel={title}
        variant="actual"
        target={mean}
        bars={first.values.flatMap((value, index) =>
          value === null
            ? []
            : [
                {
                  key: String(index),
                  value,
                  label:
                    index === 0 || index === first.values.length - 1
                      ? widget.labels[index]
                      : undefined,
                },
              ],
        )}
      />
    );
  } else {
    chart = series.map((row, index) => (
      <View key={getMappingKey(index, index)} className="gap-1">
        {row.label ? <Text size="sm">{row.label}</Text> : null}
        <LineChart
          accessibilityLabel={row.label || title}
          series={row.values}
          xLabels={labels}
          formatY={(value) => format(value, row.unit)}
        />
      </View>
    ));
  }
  return (
    <View className="gap-2">
      {widget.title ? <Text>{widget.title}</Text> : null}
      {chart}
    </View>
  );
}
