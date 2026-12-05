import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { Bar, CartesianChart, Line } from 'victory-native';

import { useChartBarColor } from '@/features/energy/hooks/use-chart-bar-color';
import type { EnergyRange, EnergySeries } from '@/features/energy/schemas';
import { formatNumber } from '@/lib/format';
import { toCssColor } from '@/lib/nav-theme';

export function UsageChart({ series, range }: { series: EnergySeries; range: EnergyRange }) {
  const { t, i18n } = useTranslation();
  const barColor = useChartBarColor();
  const neutral = useCSSVariable('--neutral');
  const lineColor = typeof neutral === 'string' ? toCssColor(neutral) : barColor;
  const { points, previous, totalKwh, previousKwh } = series;
  const axisFormat = new Intl.DateTimeFormat(i18n.language, {
    timeZone: 'Asia/Ho_Chi_Minh',
    ...(range === 'day'
      ? { hour: '2-digit', minute: '2-digit' }
      : { day: 'numeric', month: 'numeric' }),
  });
  const labelIndices = new Set([0, Math.floor(points.length / 2), points.length - 1]);
  const showPrevious = previous.some(({ kwh }) => kwh > 0);
  const data = points.map(({ kwh }, index) => ({
    index,
    current: kwh,
    previous: previous[index]?.kwh ?? null,
  }));
  const summary = t(showPrevious ? 'stats.chartComparison' : 'stats.chartUsage', {
    current: formatNumber(totalKwh, i18n.language, { maximumFractionDigits: 1 }),
    previous: formatNumber(previousKwh, i18n.language, { maximumFractionDigits: 1 }),
  });

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={summary}>
      <View className="flex-row items-center justify-between gap-3 px-4">
        <Text className="text-muted-foreground text-xs">{t('stats.kwh')}</Text>
        {showPrevious ? (
          <View className="flex-row items-center gap-2">
            <View className="h-0.5 w-4 rounded-full bg-neutral/60" />
            <Text className="text-muted-foreground text-xs">{t('stats.previous')}</Text>
          </View>
        ) : null}
      </View>
      <View className="h-96 w-full">
        {barColor ? (
          <CartesianChart
            data={data}
            xKey="index"
            yKeys={['current', 'previous']}
            domain={{ y: [0] }}
            domainPadding={{ left: 12, right: 12, top: 12 }}
          >
            {({ chartBounds, points: plotted }) => (
              <>
                <Bar
                  points={plotted.current}
                  chartBounds={chartBounds}
                  color={barColor}
                  roundedCorners={{ topLeft: 3, topRight: 3 }}
                />
                {showPrevious && lineColor ? (
                  <Line points={plotted.previous} color={lineColor} opacity={0.6} strokeWidth={2} />
                ) : null}
              </>
            )}
          </CartesianChart>
        ) : null}
      </View>
      <View className="flex-row justify-between gap-2 px-4">
        {points
          .filter((_, index) => labelIndices.has(index))
          .map(({ at }) => (
            <Text key={at} className="shrink text-muted-foreground text-xs">
              {axisFormat.format(new Date(at))}
            </Text>
          ))}
      </View>
    </View>
  );
}
