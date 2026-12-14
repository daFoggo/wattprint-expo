import { useMappingHelper } from '@shopify/flash-list';
import { ScrollView, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useCSSVariable } from 'uniwind';

import { BarChart } from '@/components/charts/bar-chart';
import { LineChart } from '@/components/charts/line-chart';
import { Legend, type Tone } from '@/components/charts/stack-bar';
import { Text } from '@/components/ui/text';
import { axisLabels, chartView, tableCell } from '@/features/copilot/chart';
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
  const format = (value: number, unit: string | null | undefined) =>
    [number.format(value), unit].filter(Boolean).join(' ');
  const axis = axisLabels(widget.labels, locale);
  const labels = axis.length > 1 ? [axis[0], axis[axis.length - 1]] : axis;
  const picked = chartView(widget);
  const first = picked.view === 'table' ? undefined : picked.series[0];
  // A donut cannot repeat a tone (more slices: table) or draw a negative; bars skip negatives too.
  const view =
    picked.view === 'donut' && first && first.values.length > donutTones.length
      ? { view: 'table' as const }
      : picked.view === 'donut' && first?.values.some((value) => value < 0)
        ? { ...picked, view: 'area' as const }
        : picked.view === 'combo' && first?.values.some((value) => value < 0)
          ? { view: 'area' as const, series: picked.series, unit: picked.unit }
          : picked;
  let chart;
  if (view.view === 'table') {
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
                  {tableCell(value, locale)}
                </Text>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    );
  } else if (view.view === 'donut') {
    const [row] = view.series;
    chart = (
      <Donut
        label={title}
        items={row.values.map((value, index) => ({
          key: String(index),
          label: axis[index] ?? String(index + 1),
          value: format(value, widget.series[0]?.unit),
          amount: value,
        }))}
      />
    );
  } else if (view.view === 'kpi') {
    // A KPI reads as its latest value, like the web.
    chart = view.series.map((row, index) => (
      <Text key={getMappingKey(index, index)} size="lg" bold>
        {`${row.label} ${format(row.values.at(-1) ?? 0, widget.series[index]?.unit)}`}
      </Text>
    ));
  } else if (view.view === 'combo') {
    const [row] = view.series;
    chart = (
      <BarChart
        accessibilityLabel={title}
        variant="actual"
        target={view.average[0]}
        bars={row.values.map((value, index) => ({
          key: String(index),
          value,
          label: index === 0 || index === row.values.length - 1 ? axis[index] : undefined,
        }))}
      />
    );
  } else {
    chart = view.series.map((row, index) => (
      <View key={getMappingKey(index, index)} className="gap-1">
        {row.label ? <Text size="sm">{row.label}</Text> : null}
        <LineChart
          accessibilityLabel={row.label || title}
          series={row.values}
          xLabels={labels}
          formatY={(value) => format(value, widget.series[index]?.unit)}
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
