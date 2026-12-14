import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Headline, HeadlineEm } from '@/components/shared/headline';
import { LineChart } from '@/components/charts/line-chart';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { RangeBar } from '@/features/billing/components/range-bar';
import { forecastConfidence, type ForecastChartData } from '@/features/billing/forecast';
import type { BillForecast } from '@/features/billing/schemas';
import { formatCurrency, formatMoneyShort, formatNumber, formatVnDayLabel } from '@/lib/format';

import { formatSignedPercent } from '@/screens/money/format-helpers';

const CONFIDENCE_VARIANT = {
  high: 'success',
  medium: 'warning',
  low: 'secondary',
} as const;

export function ForecastOverview({
  forecast,
  vsLast,
}: {
  forecast: BillForecast;
  vsLast: number | null;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;

  return (
    <View className="gap-2">
      <Headline>
        <Trans
          i18nKey="money.forecastHeadlineNext"
          values={{ money: formatMoneyShort(forecast.amount, locale), tier: forecast.tier }}
          components={{ em: <HeadlineEm /> }}
        />
      </Headline>
      <View className="flex-row flex-wrap items-center gap-2">
        {vsLast !== null ? (
          Math.abs(vsLast) < 0.005 ? (
            <Badge variant="secondary">
              <BadgeText>{t('money.sameAsLast')}</BadgeText>
            </Badge>
          ) : (
            <Badge variant={vsLast > 0 ? 'warning' : 'success'}>
              <BadgeText>
                {t('money.vsLastPct', { pct: formatSignedPercent(vsLast, locale) })}
              </BadgeText>
            </Badge>
          )
        ) : null}
        {forecast.simulated.length > 0 ? (
          <Badge variant="warning">
            <BadgeText>{t('money.simulated')}</BadgeText>
          </Badge>
        ) : null}
      </View>
    </View>
  );
}

/** The overview on its way: a two-line headline over its badge. */
export function ForecastOverviewSkeleton() {
  return (
    <Skeleton className="gap-2">
      <Bone className="h-[34px]" />
      <Bone className="h-[34px] w-1/2" />
      <Bone className="h-6 w-32" />
    </Skeleton>
  );
}

/** The headline card on its way: date line, amount, range bar and badges. */
export function ForecastHeadlineSkeleton() {
  return (
    <Card>
      <Skeleton className="gap-3">
        <Bone className="h-5 w-40" />
        <Bone className="h-[42px] w-48" />
        <View className="gap-1">
          <View className="h-5 justify-center px-2">
            <Bone className="h-2" />
          </View>
          <View className="flex-row justify-between gap-2">
            <Bone className="h-4 w-16" />
            <Bone className="h-4 w-20" />
            <Bone className="h-4 w-16" />
          </View>
        </View>
        <View className="flex-row gap-2">
          <Bone className="h-6 w-40" />
          <Bone className="h-6 w-24" />
        </View>
      </Skeleton>
    </Card>
  );
}

export function ForecastHeadlineCard({
  forecast,
  vsLast,
}: {
  forecast: BillForecast;
  vsLast: number | null;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const confidence = forecastConfidence(forecast);
  const hasRange = forecast.method === 'context' && forecast.amountP90 > forecast.amountP10;

  return (
    <Card>
      <Text size="sm" className="text-muted-foreground">
        {t('money.mostLikelyOn', { date: formatVnDayLabel(forecast.periodEnd, locale) })}
      </Text>
      <Text size="3xl" bold className="text-foreground tabular-nums">
        {`~${formatCurrency(forecast.amount, locale, 'VND')}`}
      </Text>

      {hasRange ? (
        <RangeBar
          low={forecast.amountP10}
          expected={forecast.amount}
          high={forecast.amountP90}
          lowLabel={formatCurrency(forecast.amountP10, locale, 'VND')}
          midLabel={t('money.eightInTen')}
          highLabel={formatCurrency(forecast.amountP90, locale, 'VND')}
          accessibilityLabel={t('money.rangeSummary', {
            low: formatCurrency(forecast.amountP10, locale, 'VND'),
            high: formatCurrency(forecast.amountP90, locale, 'VND'),
            kwhLow: formatNumber(Math.round(forecast.kwhP10), locale),
            kwhHigh: formatNumber(Math.round(forecast.kwhP90), locale),
          })}
        />
      ) : (
        <Text size="sm" className="text-muted-foreground tabular-nums">
          {t('money.forecastKwhTier', {
            kwh: formatNumber(Math.round(forecast.kwh), locale),
            tier: forecast.tier,
          })}
        </Text>
      )}

      <View className="flex-row flex-wrap items-center gap-2">
        {forecast.next ? (
          <Badge variant="warning">
            <BadgeText>
              {forecast.next.probability !== null && forecast.next.probability < 0.95
                ? t('money.nextTierLikely', {
                    pct: `${formatNumber(Math.round(forecast.next.probability * 100), locale)}%`,
                    tier: forecast.next.tier,
                    date: formatVnDayLabel(forecast.next.on, locale),
                  })
                : t('money.nextTierAround', {
                    tier: forecast.next.tier,
                    date: formatVnDayLabel(forecast.next.on, locale),
                  })}
            </BadgeText>
          </Badge>
        ) : null}

        {vsLast !== null ? (
          Math.abs(vsLast) < 0.005 ? (
            <Badge variant="secondary">
              <BadgeText>{t('money.sameAsLast')}</BadgeText>
            </Badge>
          ) : (
            <Badge variant={vsLast > 0 ? 'warning' : 'success'}>
              <BadgeText>
                {t('money.vsLastPct', { pct: formatSignedPercent(vsLast, locale) })}
              </BadgeText>
            </Badge>
          )
        ) : null}

        <Badge variant={CONFIDENCE_VARIANT[confidence]}>
          <BadgeText>{t(`money.confidence.${confidence}`)}</BadgeText>
        </Badge>

        {forecast.simulated.length > 0 ? (
          <Badge variant="warning">
            <BadgeText>{t('money.simulated')}</BadgeText>
          </Badge>
        ) : null}
      </View>
    </Card>
  );
}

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
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;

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
