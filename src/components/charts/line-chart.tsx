import { useMappingHelper } from '@shopify/flash-list';
import { DashPathEffect } from '@shopify/react-native-skia';
import { View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { Area, AreaRange, CartesianChart, Line, Scatter, type PointsArray } from 'victory-native';

import { Text } from '@/components/ui/text';
import { toCssColor } from '@/lib/nav-theme';

export type LineBandPoint = {
  low: number;
  high: number;
} | null;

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

type ChartDatum = {
  x: number;
  y: number | null;
  projected: number | null;
  comparison: number | null;
  bandLow: number | null;
  bandHigh: number | null;
};

type YKey = Exclude<keyof ChartDatum, 'x'>;

const Y_KEYS: YKey[] = ['y', 'projected', 'comparison', 'bandLow', 'bandHigh'];
const DEFAULT_HEIGHT = 160;

const asColor = (token: string | number | undefined) =>
  typeof token === 'string' ? toCssColor(token) : undefined;

const finiteOrNull = (value: number | null | undefined): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

// AreaRange connects its upper and reversed lower arrays into one polygon; splitting contiguous
// non-null runs keeps disjoint bands (such as device runs) from bridging across gaps or y=0.
function splitBandSegments(
  upper: PointsArray,
  lower: PointsArray,
): { upper: PointsArray; lower: PointsArray }[] {
  const segments: { upper: PointsArray; lower: PointsArray }[] = [];
  let currentUpper: PointsArray = [];
  let currentLower: PointsArray = [];

  for (let i = 0; i < upper.length && i < lower.length; i++) {
    const u = upper[i];
    const l = lower[i];
    if (typeof u.y === 'number' && typeof l.y === 'number') {
      currentUpper.push(u);
      currentLower.push(l);
    } else {
      if (currentUpper.length >= 2) {
        segments.push({ upper: currentUpper, lower: currentLower });
      }
      currentUpper = [];
      currentLower = [];
    }
  }
  if (currentUpper.length >= 2) {
    segments.push({ upper: currentUpper, lower: currentLower });
  }
  return segments;
}

export function LineChart({
  series,
  projected,
  comparison,
  band,
  reference,
  xLabels,
  formatY,
  highlightIndex,
  accessibilityLabel,
  height = DEFAULT_HEIGHT,
  className,
}: LineChartProps) {
  const { getMappingKey } = useMappingHelper();
  const [primary, neutral, warning, card] = useCSSVariable([
    '--primary',
    '--neutral',
    '--warning',
    '--card',
  ]).map(asColor);

  const count = Math.max(
    series.length,
    projected?.length ?? 0,
    comparison?.values.length ?? 0,
    band?.points.length ?? 0,
  );
  if (count === 0) return null;

  const data: ChartDatum[] = [];
  const allValues: number[] = [];
  let hasPrimary = false;
  let hasProjected = false;
  let hasComparison = false;
  let hasBand = false;

  for (let x = 0; x < count; x++) {
    const y = finiteOrNull(series[x]);
    const proj = finiteOrNull(projected?.[x]);
    const comp = finiteOrNull(comparison?.values[x]);
    const rawBand = band?.points[x];
    const lowRaw = finiteOrNull(rawBand?.low);
    const highRaw = finiteOrNull(rawBand?.high);
    const bandLow = lowRaw !== null && highRaw !== null ? Math.min(lowRaw, highRaw) : null;
    const bandHigh = lowRaw !== null && highRaw !== null ? Math.max(lowRaw, highRaw) : null;

    if (y !== null) {
      hasPrimary = true;
      allValues.push(y);
    }
    if (proj !== null) {
      hasProjected = true;
      allValues.push(proj);
    }
    if (comp !== null) {
      hasComparison = true;
      allValues.push(comp);
    }
    if (bandLow !== null && bandHigh !== null) {
      hasBand = true;
      allValues.push(bandLow, bandHigh);
    }

    data.push({ x, y, projected: proj, comparison: comp, bandLow, bandHigh });
  }

  if (allValues.length === 0) return null;

  const refValue = finiteOrNull(reference?.value);
  if (refValue !== null) allValues.push(refValue);

  const minY = Math.min(0, ...allValues);
  const rawMaxY = Math.max(...allValues);
  const maxY = rawMaxY <= minY ? minY + 1 : rawMaxY;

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
          <CartesianChart
            data={data}
            xKey="x"
            yKeys={Y_KEYS}
            domain={{ x: [0, Math.max(1, count - 1)], y: [minY, maxY] }}
            domainPadding={{ top: formatY ? 22 : 12, bottom: 4, left: 6, right: 6 }}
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
                      key={getMappingKey(index, index)}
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
                        <DashPathEffect intervals={[5, 4]} />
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
                      <DashPathEffect intervals={[4, 4]} />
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
                      <DashPathEffect intervals={[5, 5]} />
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
