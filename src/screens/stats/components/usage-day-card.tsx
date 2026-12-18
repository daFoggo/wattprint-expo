import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { awayBandsForDays } from '@/features/energy/away';
import { dayLabel, periodDelta, type DailyTrendData } from '@/features/energy/days';
import type { AwayPeriod } from '@/features/energy/schemas';
import { LineChart } from '@/components/charts/line-chart';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { formatNumber, formatSignedPercent } from '@/lib/format';

export function UsageDayCard({
  trend,
  locale,
  awayPeriods,
}: {
  trend: DailyTrendData;
  locale: string;
  awayPeriods?: readonly AwayPeriod[];
}) {
  const { t } = useTranslation();
  const avg = trend.total / trend.days.length;
  const delta = periodDelta(trend.total, trend.previousTotal);
  const awayLabel = t('stats.away.label');
  const awayBands = awayBandsForDays(
    awayPeriods,
    trend.days[0]?.date,
    trend.days[trend.days.length - 1]?.date,
    'line',
  ).map((band) => ({ ...band, label: awayLabel }));

  return (
    <Card>
      <Text size="sm" className="text-muted-foreground">
        {t('stats.usage.dayAverage')}
      </Text>
      <View className="flex-row flex-wrap items-center gap-2">
        <Text size="3xl" bold className="text-foreground tabular-nums">
          {`${formatNumber(avg, locale, { maximumFractionDigits: 1 })} kWh`}
        </Text>
        {delta !== null ? (
          <Badge variant={delta > 0 ? 'warning' : 'success'}>
            <BadgeText>
              {t('stats.usage.vsPrevious', { pct: formatSignedPercent(delta, locale) })}
            </BadgeText>
          </Badge>
        ) : null}
      </View>
      <LineChart
        series={trend.days.map((d) => d.value)}
        comparison={{ values: trend.rollingAverage, style: 'dashed' }}
        rangeBands={awayBands}
        xLabels={[trend.days[0], trend.days[trend.days.length - 1]].map(({ date }) =>
          dayLabel(date, locale, { day: 'numeric', month: 'numeric' }),
        )}
        accessibilityLabel={t('stats.usage.dayChartSummary', {
          count: trend.days.length,
          avg: formatNumber(avg, locale, { maximumFractionDigits: 1 }),
        })}
      />
      <Text size="xs" className="text-muted-foreground">
        {t('stats.usage.rollingAverage')}
      </Text>
      {awayBands.length > 0 ? (
        <Text size="xs" className="text-muted-foreground">
          {t('stats.away.standby')}
        </Text>
      ) : null}
    </Card>
  );
}
