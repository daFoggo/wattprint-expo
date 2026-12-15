import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { LineChart } from '@/components/charts/line-chart';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { type ForecastChartData } from '@/features/billing/forecast';
import { formatNumber, formatVnDayLabel } from '@/lib/format';
import { useLocale } from '@/i18n/use-locale';

export function ForecastCumulativeContent({
  chart,
  periodStart,
  periodEnd,
  usedKwh,
  forecastKwh,
}: {
  chart: ForecastChartData;
  periodStart: string;
  periodEnd: string;
  usedKwh: number;
  forecastKwh: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();

  return (
    <>
      <LineChart
        series={chart.series}
        projected={chart.projected}
        band={chart.band}
        comparison={chart.comparison}
        highlightIndex={chart.highlightIndex}
        formatY={(value) => t('money.kwhShort', { kwh: formatNumber(Math.round(value), locale) })}
        xLabels={[formatVnDayLabel(periodStart, locale), formatVnDayLabel(periodEnd, locale)]}
        accessibilityLabel={t('money.cumulativeSummary', {
          used: formatNumber(Math.round(usedKwh), locale),
          forecast: formatNumber(Math.round(forecastKwh), locale),
          date: formatVnDayLabel(periodEnd, locale),
        })}
      />
      <View className="flex-row flex-wrap items-center gap-4 pt-1">
        <View className="flex-row items-center gap-2">
          <View className="bg-primary h-0.5 w-3 rounded-full" />
          <Text size="xs" className="text-muted-foreground">
            {t('money.legendActual')}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <View className="border-primary h-0.5 w-3 border-t-2 border-dashed" />
          <Text size="xs" className="text-muted-foreground">
            {t('money.legendForecast')}
          </Text>
        </View>
        {chart.comparison ? (
          <View className="flex-row items-center gap-2">
            <View className="bg-neutral h-0.5 w-3 rounded-full" />
            <Text size="xs" className="text-muted-foreground">
              {t('money.legendLastCycle')}
            </Text>
          </View>
        ) : null}
      </View>
    </>
  );
}

/** The chart inside the cumulative card: plot, period ends and legend. */
export function ForecastCumulativeSkeleton() {
  return (
    <Skeleton className="gap-3">
      <View className="gap-2">
        <Bone className="h-40 rounded-2xl" />
        <Bone className="h-4" />
      </View>
      <View className="pt-1">
        <Bone className="h-4 w-48" />
      </View>
    </Skeleton>
  );
}

export function ForecastCumulativeCard({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <Card>
      <Text size="sm" className="text-muted-foreground font-semibold">
        {t('money.cumulativeTitle')}
      </Text>
      {children}
    </Card>
  );
}
