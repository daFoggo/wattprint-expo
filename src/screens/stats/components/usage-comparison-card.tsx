import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { usagePeriodSummary } from '@/features/energy/days';
import { LineChart } from '@/components/charts/line-chart';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { dayLabel, type PeriodPair } from '@/features/energy/days';
import { formatNumber, formatSignedPercent } from '@/lib/format';

export function UsageComparisonCard({
  pairs,
  comparison,
  locale,
}: {
  pairs: readonly PeriodPair[];
  comparison: 'week' | 'fourWeeks';
  locale: string;
}) {
  const { t } = useTranslation();
  const weekly = comparison === 'fourWeeks';
  const { average, delta } = usagePeriodSummary(pairs);

  return (
    <Card>
      <Text size="sm" className="text-muted-foreground">
        {t(weekly ? 'stats.usage.weekAverage' : 'stats.usage.dayAverage')}
      </Text>
      <View className="flex-row flex-wrap items-center gap-2">
        <Text size="3xl" bold className="text-foreground tabular-nums">
          {`${formatNumber(average, locale, { maximumFractionDigits: 1 })} kWh`}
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
        series={pairs.map((p) => p.current)}
        comparison={{ values: pairs.map((p) => p.previous), style: 'dashed' }}
        xLabels={pairs.map((p) =>
          weekly
            ? dayLabel(p.first, locale, { day: 'numeric', month: 'numeric' })
            : dayLabel(p.first, locale, { weekday: 'short' }),
        )}
        accessibilityLabel={t('stats.usage.weekChartSummary', { count: pairs.length })}
      />
      <Text size="xs" className="text-muted-foreground">
        {t('stats.usage.previousSeries')}
      </Text>
    </Card>
  );
}
