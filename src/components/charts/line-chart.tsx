import { useMappingHelper } from '@shopify/flash-list';
import { DashPathEffect } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { Area, AreaRange, CartesianChart, Line, Scatter } from 'victory-native';

import { Text } from '@/components/ui/text';
import { asCssColor } from '@/lib/color';

import {
  buildLineChartData,
  splitBandSegments,
  type ChartDatum,
  type LineBandPoint,
} from './line-chart-math';
import { RangeBands, type ChartRangeBand } from './range-bands';

export type { ChartRangeBand, LineBandPoint };

export type LineChartBand = {
  points: readonly LineBandPoint[];
  tone?: 'neutral' | 'primary';
};

export type LineChartComparison = {
  values: readonly (number | null)[];
  style?: 'solid' | 'dashed';
};

export type LineChartReference = {
  value: number;
  label?: string;
  tone?: 'warning' | 'neutral';
};

export type LineChartProps = {
  /** Primary (actual) series. Use `null` for gaps or trailing projected slots. */
  series: readonly (number | null)[];
  /** Optional dashed continuation of the primary series (same x indices as `series`). */
  projected?: readonly (number | null)[];
  /** Optional second (comparison) series, e.g. previous billing cycle, drawn in `neutral`. */
  comparison?: LineChartComparison;
  /** Optional shaded range band (typical range in `neutral`, forecast fan or device runs in `primary`). */
  band?: LineChartBand;
  /** Optional vertical shaded time ranges drawn behind the line (e.g. away periods). */
  rangeBands?: readonly ChartRangeBand[];
  /** Optional horizontal dashed reference line (e.g. EVN tier threshold). */
  reference?: LineChartReference;
  /** Optional x-axis labels rendered as React Native `Text` outside the Skia canvas. */
  xLabels?: readonly string[];
  /** Labels the scale's top and bottom values (the chart owns the domain), as RN `Text`. */
  formatY?: (value: number) => string;
  /** Index on `series` to mark with a halo dot (e.g. "today" on the forecast chart). */
  highlightIndex?: number;
  /** Accessible summary of the chart data for TalkBack and VoiceOver. */
  accessibilityLabel: string;
  /** Chart canvas height in dp (default 160). */
  height?: number;
  /** Optional layout className for the outer container. */
  className?: string;
};

type YKey = Exclude<keyof ChartDatum, 'x'>;

const Y_KEYS: YKey[] = ['y', 'projected', 'comparison', 'bandLow', 'bandHigh'];
const DEFAULT_HEIGHT = 160;
const COMPARISON_DASH = [5, 4];
const REFERENCE_DASH = [4, 4];
const PROJECTED_DASH = [5, 5];

export function LineChart({
  series,
  projected,
  comparison,
  band,
  rangeBands,
  reference,
  xLabels,
  formatY,
  highlightIndex,
  accessibilityLabel,
  height = DEFAULT_HEIGHT,
  className,
}: LineChartProps) {
  const { getMappingKey } = useMappingHelper();
  const [rawPrimary, rawNeutral, rawWarning, rawCard] = useCSSVariable([
    '--primary',
    '--neutral',
    '--warning',
    '--card',
  ]);
  const [primary, neutral, warning, card] = useMemo(
    () => [rawPrimary, rawNeutral, rawWarning, rawCard].map(asCssColor),
    [rawCard, rawNeutral, rawPrimary, rawWarning],
  );

  const comparisonValues = comparison?.values;
  const bandPoints = band?.points;
  const referenceValue = reference?.value;
  const chart = useMemo(
    () =>
      buildLineChartData({
        series,
        projected,
        comparisonValues,
        bandPoints,
        referenceValue,
      }),
    [bandPoints, comparisonValues, projected, referenceValue, series],
  );

  const hasYLabel = Boolean(formatY);
  const domain = useMemo(
    () =>
      chart
        ? {
            x: [0, Math.max(1, chart.count - 1)] as [number, number],
            y: [chart.minY, chart.maxY] as [number, number],
          }
        : undefined,
    [chart],
  );
  const domainPadding = useMemo(
    () => ({ top: hasYLabel ? 22 : 12, bottom: 4, left: 6, right: 6 }),
    [hasYLabel],
  );

  if (!chart || !domain) return null;

  const { data, hasPrimary, hasProjected, hasComparison, hasBand, refValue, minY, maxY } = chart;
  const bandColor = band?.tone === 'primary' ? primary : neutral;
  const referenceColor = reference?.tone === 'neutral' ? neutral : warning;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      className={className}
    >
      {reference?.label ? (
        <Text
          size="xs"
          className={`mb-1 ${reference.tone === 'neutral' ? 'text-muted-foreground' : 'text-warning-strong'}`}
        >
          {reference.label}
        </Text>
      ) : null}
      {/* The plot takes the full width so it starts where the first x label does; scale labels sit inside it. */}
      <View>
        <View style={{ height }}>
          <RangeBands bands={rangeBands} layer="fill" insetStyle={domainPadding} />
          <CartesianChart
            data={data}
            xKey="x"
            yKeys={Y_KEYS}
            domain={domain}
            domainPadding={domainPadding}
          >
            {({ points, chartBounds, yScale }) => {
              const bandSegments = hasBand
                ? splitBandSegments(points.bandHigh, points.bandLow)
                : [];
              const highlightPoint =
                highlightIndex !== undefined &&
                highlightIndex >= 0 &&
                highlightIndex < points.y.length
                  ? // An unfinished last bucket lives only on the dashed tail.
                    typeof points.y[highlightIndex]?.y === 'number'
                    ? points.y[highlightIndex]
                    : points.projected[highlightIndex]
                  : undefined;

              return (
                <>
                  {bandSegments.map((segment, index) => (
                    <AreaRange
                      key={getMappingKey(segment.upper[0]?.xValue ?? index, index)}
                      upperPoints={segment.upper}
                      lowerPoints={segment.lower}
                      color={bandColor}
                      opacity={0.14}
                    />
                  ))}
                  {hasComparison ? (
                    <Line
                      points={points.comparison}
                      color={neutral}
                      strokeWidth={2}
                      strokeCap="round"
                    >
                      {comparison?.style === 'dashed' ? (
                        <DashPathEffect intervals={COMPARISON_DASH} />
                      ) : null}
                    </Line>
                  ) : null}
                  {refValue !== null ? (
                    <Line
                      points={[
                        { x: chartBounds.left, xValue: 0, y: yScale(refValue), yValue: refValue },
                        { x: chartBounds.right, xValue: 1, y: yScale(refValue), yValue: refValue },
                      ]}
                      color={referenceColor}
                      strokeWidth={1.5}
                    >
                      <DashPathEffect intervals={REFERENCE_DASH} />
                    </Line>
                  ) : null}
                  {hasPrimary ? (
                    <>
                      <Area
                        points={points.y}
                        y0={chartBounds.bottom}
                        color={primary}
                        opacity={0.14}
                      />
                      <Line points={points.y} color={primary} strokeWidth={2.5} strokeCap="round" />
                    </>
                  ) : null}
                  {hasProjected ? (
                    <Line
                      points={points.projected}
                      color={primary}
                      strokeWidth={2.5}
                      strokeCap="round"
                    >
                      <DashPathEffect intervals={PROJECTED_DASH} />
                    </Line>
                  ) : null}
                  {highlightPoint && typeof highlightPoint.y === 'number' ? (
                    <>
                      <Scatter
                        points={[highlightPoint]}
                        radius={10}
                        color={primary}
                        opacity={0.18}
                      />
                      <Scatter points={[highlightPoint]} radius={6} color={card} />
                      <Scatter points={[highlightPoint]} radius={4} color={primary} />
                    </>
                  ) : null}
                </>
              );
            }}
          </CartesianChart>
          <RangeBands bands={rangeBands} layer="label" insetStyle={domainPadding} />
        </View>
        {formatY ? (
          // The top label sits in the padding above the highest point; a zero floor needs no label.
          <>
            <Text
              size="xs"
              className="text-muted-foreground absolute top-0 left-0"
              pointerEvents="none"
            >
              {formatY(maxY)}
            </Text>
            {minY !== 0 ? (
              <Text
                size="xs"
                className="text-muted-foreground absolute bottom-1 left-0"
                pointerEvents="none"
              >
                {formatY(minY)}
              </Text>
            ) : null}
          </>
        ) : null}
      </View>
      {xLabels && xLabels.length > 0 ? (
        <View className="mt-2 flex-row justify-between gap-2">
          {xLabels.map((label, index) => (
            <Text
              key={getMappingKey(`${index}-${label}`, index)}
              size="xs"
              className="text-muted-foreground"
            >
              {label}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}
