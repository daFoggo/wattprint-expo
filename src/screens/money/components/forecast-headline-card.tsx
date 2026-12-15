import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ConfidenceBadge } from '@/components/shared/confidence-badge';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { RangeBar } from '@/screens/money/components/range-bar';
import { forecastConfidence } from '@/features/billing/forecast';
import type { BillForecast } from '@/features/billing/schemas';
import { formatCurrency, formatNumber, formatVnDayLabel } from '@/lib/format';
import { useLocale } from '@/i18n/use-locale';

import { ForecastDeltaBadge } from './forecast-delta-badge';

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
  const { t } = useTranslation();
  const locale = useLocale();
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

        <ForecastDeltaBadge vsLast={vsLast} />

        <ConfidenceBadge level={confidence} label={t(`money.confidence.${confidence}`)} />

        {forecast.simulated.length > 0 ? (
          <Badge variant="warning">
            <BadgeText>{t('money.simulated')}</BadgeText>
          </Badge>
        ) : null}
      </View>
    </Card>
  );
}
