import { type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BarChart } from '@/components/charts/bar-chart';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { dayLabel, type DailyTrendData } from '@/features/energy/days';
import { formatNumber } from '@/lib/format';

type DailyPowerCardProps = {
  trend: DailyTrendData;
  locale: string;
  status?: ReactNode;
};

export function DailyPowerCard({ trend, locale, status }: DailyPowerCardProps) {
  const { t } = useTranslation();

  return (
    <Card>
      <Text size="sm" className="text-muted-foreground">
        {t('stats.power.dailyAverage')}
      </Text>
      {status}
      <Text size="3xl" bold className="text-primary-strong tabular-nums">
        {`${formatNumber(trend.total / trend.days.length, locale, {
          maximumFractionDigits: 1,
        })} kWh`}
      </Text>
      <BarChart
        bars={trend.days.map((d, index) => ({
          key: d.date,
          value: d.value,
          current: index === trend.days.length - 1,
          label:
            index === 0 || index === trend.days.length - 1
              ? dayLabel(d.date, locale, { day: 'numeric', month: 'numeric' })
              : '',
        }))}
        accessibilityLabel={t('stats.power.dailyChartSummary', {
          count: trend.days.length,
          avg: formatNumber(trend.total / trend.days.length, locale, {
            maximumFractionDigits: 1,
          }),
        })}
      />
    </Card>
  );
}

/** Inside the daily card, under its label: average, bars and their labels. */
export function DailyPowerSkeleton() {
  return (
    <Skeleton className="gap-3">
      <Bone className="h-[42px] w-28" />
      <View className="gap-2">
        <Bone className="h-32 rounded-2xl" />
        <Bone className="h-4" />
      </View>
    </Skeleton>
  );
}
