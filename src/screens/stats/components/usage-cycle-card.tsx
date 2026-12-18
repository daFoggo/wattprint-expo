import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { LineChart } from '@/components/charts/line-chart';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { awayBandsForDays } from '@/features/energy/away';
import { dayLabel, type CycleComparison } from '@/features/energy/days';
import type { AwayPeriod } from '@/features/energy/schemas';
import { formatNumber } from '@/lib/format';

export function UsageCycleCard({
  cycle,
  locale,
  awayPeriods,
}: {
  cycle: CycleComparison;
  locale: string;
  awayPeriods?: readonly AwayPeriod[];
}) {
  const { t } = useTranslation();
  const totalNow = cycle.current[cycle.current.length - 1] ?? 0;
  const awayLabel = t('stats.away.label');
  const awayBands = awayBandsForDays(
    awayPeriods,
    cycle.dates[0],
    cycle.dates[cycle.dates.length - 1],
    'line',
  ).map((band) => ({ ...band, label: awayLabel }));
  const midIndex = Math.floor((cycle.dates.length - 1) / 2);
  const xLabels =
    cycle.dates.length >= 3
      ? [0, midIndex, cycle.dates.length - 1].map((i) =>
          dayLabel(cycle.dates[i], locale, { day: 'numeric', month: 'numeric' }),
        )
      : cycle.dates.map((d) => dayLabel(d, locale, { day: 'numeric', month: 'numeric' }));

  return (
    <Card>
      <Text size="sm" className="text-muted-foreground">
        {t('stats.usage.cycleTotal')}
      </Text>
      <View className="flex-row flex-wrap items-center gap-2">
        <Text size="3xl" bold className="text-foreground tabular-nums">
          {`${formatNumber(totalNow, locale, { maximumFractionDigits: 1 })} kWh`}
        </Text>
        {cycle.changeRatio !== null ? (
          <Badge variant={cycle.changeRatio > 0 ? 'warning' : 'success'}>
            <BadgeText>
              {t(cycle.changeRatio <= 0 ? 'stats.usage.cycleLess' : 'stats.usage.cycleMore', {
                pct: formatNumber(Math.abs(cycle.changeRatio), locale, {
                  style: 'percent',
                  maximumFractionDigits: 0,
                }),
              })}
            </BadgeText>
          </Badge>
        ) : null}
      </View>
      {cycle.changeRatio === null ? (
        <Text size="sm" className="text-muted-foreground">
          {t('stats.usage.cycleNew')}
        </Text>
      ) : null}
      <LineChart
        series={cycle.current}
        comparison={{ values: cycle.previous, style: 'dashed' }}
        rangeBands={awayBands}
        formatY={(v) => `${formatNumber(v, locale, { maximumFractionDigits: 0 })} kWh`}
        xLabels={xLabels}
        highlightIndex={cycle.current.length - 1}
        accessibilityLabel={t('stats.usage.cycleChartSummary', {
          current: formatNumber(totalNow, locale, { maximumFractionDigits: 1 }),
        })}
      />
      <View className="flex-row flex-wrap items-center gap-4">
        <View className="flex-row items-center gap-2">
          <View className="bg-primary h-1 w-3 rounded-full" />
          <Text size="xs" className="text-muted-foreground">
            {t('stats.usage.thisCycle')}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <View className="bg-neutral h-1 w-3 rounded-full" />
          <Text size="xs" className="text-muted-foreground">
            {t('stats.usage.lastCycle')}
          </Text>
        </View>
      </View>
      {awayBands.length > 0 ? (
        <Text size="xs" className="text-muted-foreground">
          {t('stats.away.standby')}
        </Text>
      ) : null}
    </Card>
  );
}

/** One mode on its way: the chart card under its label, then the rows of the breakdown. */
