import { type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { LineChart } from '@/components/charts/line-chart';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { awayBandsForPoints, isMostlyAway } from '@/features/energy/away';
import type { AwayPeriod, PowerSeriesData } from '@/features/energy/schemas';
import {
  hasUnfinishedPowerBucket,
  type PowerPoint,
  type PowerRange,
} from '@/features/energy/expected';
import { formatNumber, formatSignedPercent, formatVnDayLabel, formatVnTime } from '@/lib/format';

function formatPowerXLabels(
  points: readonly PowerPoint[],
  range: PowerRange,
  locale: string,
): string[] {
  if (points.length === 0) return [];
  const indices =
    points.length >= 3
      ? [0, Math.floor((points.length - 1) / 2), points.length - 1]
      : points.map((_, i) => i);
  const formatPoint = (ts: number) =>
    range === 'day'
      ? formatVnTime(ts, locale)
      : formatVnDayLabel(ts, locale, { day: 'numeric', month: 'numeric' });
  return indices.map((index) => formatPoint(points[index].ts));
}

type PowerChartCardProps = {
  data: PowerSeriesData;
  range: PowerRange;
  locale: string;
  awayPeriods?: readonly AwayPeriod[];
  status?: ReactNode;
};

export function PowerChartCard({ data, range, locale, awayPeriods, status }: PowerChartCardProps) {
  const { t } = useTranslation();
  const unfinished = hasUnfinishedPowerBucket(range, data.points, data.now);
  const values = data.points.map((point) => point.watts);
  const dashedTail = unfinished && values.length > 1;
  const awayLabel = t('stats.away.label');
  const spans = awayBandsForPoints(awayPeriods, data.points);
  const mostlyAway = isMostlyAway(spans);
  const awayBands = spans.map((band) => ({ ...band, label: awayLabel }));

  return (
    <Card>
      <Text size="sm" className="text-muted-foreground">
        {t(`stats.power.average.${range}`)}
      </Text>
      {status}
      <View className="flex-row flex-wrap items-center gap-2">
        <Text size="3xl" bold className="text-primary-strong tabular-nums">
          {`${formatNumber(Math.round(data.averageWatts ?? 0), locale)} W`}
        </Text>
        {mostlyAway ? (
          <Badge variant="default">
            <BadgeText>{awayLabel}</BadgeText>
          </Badge>
        ) : data.deltaVsUsual !== null ? (
          <Badge variant={data.deltaVsUsual > 0 ? 'warning' : 'success'}>
            <BadgeText>
              {t('stats.power.vsUsual', {
                pct: formatSignedPercent(data.deltaVsUsual, locale),
              })}
            </BadgeText>
          </Badge>
        ) : null}
      </View>

      <LineChart
        series={dashedTail ? values.slice(0, -1) : values}
        projected={
          dashedTail
            ? values.map((value, index) => (index >= values.length - 2 ? value : null))
            : undefined
        }
        comparison={data.usual ? { values: data.usual, style: 'dashed' } : undefined}
        rangeBands={awayBands}
        formatY={(v) => `${formatNumber(Math.round(v), locale)} W`}
        xLabels={formatPowerXLabels(data.points, range, locale)}
        highlightIndex={data.points.length - 1}
        accessibilityLabel={t('stats.power.chartSummary', {
          range: t(`stats.ranges.${range}`),
          avg: formatNumber(Math.round(data.averageWatts ?? 0), locale),
        })}
      />

      <View className="flex-row flex-wrap items-center gap-4">
        <View className="flex-row items-center gap-2">
          <View className="bg-primary h-1 w-3 rounded-full" />
          <Text size="xs" className="text-muted-foreground">
            {t(range === 'day' ? 'stats.power.today' : 'stats.power.usage')}
          </Text>
        </View>
        {data.usual ? (
          <View className="flex-row items-center gap-2">
            <View className="bg-neutral h-2 w-3 rounded-sm opacity-40" />
            <Text size="xs" className="text-muted-foreground">
              {t('stats.power.usual')}
            </Text>
          </View>
        ) : null}
      </View>

      {awayBands.length > 0 ? (
        <Text size="xs" className="text-muted-foreground">
          {t('stats.away.note')}
        </Text>
      ) : null}

      {data.coarsened && range === 'day' ? (
        <Text size="xs" className="text-muted-foreground">
          {t('stats.power.coarsened')}
        </Text>
      ) : null}
    </Card>
  );
}

/** Inside the power card, under its label: average, chart, x labels and legend. */
export function PowerChartSkeleton() {
  return (
    <Skeleton className="gap-3">
      <Bone className="h-[42px] w-28" />
      <View className="gap-2">
        <Bone className="h-40 rounded-2xl" />
        <Bone className="h-4" />
      </View>
      <Bone className="h-4 w-32" />
    </Skeleton>
  );
}
