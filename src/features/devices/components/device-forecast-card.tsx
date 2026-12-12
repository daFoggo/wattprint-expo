import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import {
  forecastBand,
  forecastEvidenceDir,
  forecastTrackMax,
  forecastVersusUsual,
  forecastWeekTotals,
} from '@/features/devices/forecast-math';
import type { DeviceForecast, DeviceForecastFactor } from '@/features/devices/schemas';
import { formatCurrency, formatNumber, formatVnDayLabel } from '@/lib/format';

export type DeviceForecastCardProps = {
  forecast: DeviceForecast;
  periodEnd: string;
};

const CONFIDENCE_VARIANT = {
  high: 'success',
  medium: 'warning',
  low: 'secondary',
} as const;

function factorText(
  factor: DeviceForecastFactor,
  locale: string,
  t: ReturnType<typeof useTranslation>['t'],
): string {
  const dir = forecastEvidenceDir(factor);
  const fmt1 = (value: number | null) =>
    formatNumber(value ?? 0, locale, { maximumFractionDigits: 1 });
  switch (factor.key) {
    case 'temperature':
      return t(
        dir === 'up'
          ? 'devices.forecast.factor.temperatureUp'
          : 'devices.forecast.factor.temperatureDown',
        { now: fmt1(factor.now), before: fmt1(factor.before) },
      );
    case 'humidity':
      return t(
        dir === 'up'
          ? 'devices.forecast.factor.humidityUp'
          : 'devices.forecast.factor.humidityDown',
        { now: fmt1(factor.now), before: fmt1(factor.before) },
      );
    case 'sun':
      return t(dir === 'up' ? 'devices.forecast.factor.sunUp' : 'devices.forecast.factor.sunDown', {
        now: fmt1(factor.now),
        before: fmt1(factor.before),
      });
    case 'rain':
      return t(
        dir === 'up' ? 'devices.forecast.factor.rainUp' : 'devices.forecast.factor.rainDown',
        { now: fmt1(factor.now), before: fmt1(factor.before) },
      );
    case 'calendar':
      return t('devices.forecast.factor.calendar', {
        now: formatNumber(factor.now ?? 0, locale, { maximumFractionDigits: 0 }),
        before: formatNumber(factor.before ?? 0, locale, { maximumFractionDigits: 1 }),
      });
    case 'occupancy':
      return t(
        dir === 'up'
          ? 'devices.forecast.factor.occupancyUp'
          : 'devices.forecast.factor.occupancyDown',
      );
    case 'trend':
      return t(
        dir === 'up' ? 'devices.forecast.factor.trendUp' : 'devices.forecast.factor.trendDown',
        { now: fmt1(factor.now), before: fmt1(factor.before) },
      );
    case 'other':
      return t('devices.forecast.factor.other');
  }
}

export function DeviceForecastCard({ forecast, periodEnd }: DeviceForecastCardProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const max = forecastTrackMax(forecast.nextDays);
  const week = forecastWeekTotals(forecast.nextDays);
  const explain = forecast.explain;
  const vs =
    explain && (forecast.method === 'weekday' || explain.explainable)
      ? forecastVersusUsual(explain)
      : null;

  const fmtKwh = (value: number) => formatNumber(value, locale, { maximumFractionDigits: 1 });
  const fmtKwhDay = (value: number) => formatNumber(value, locale, { maximumFractionDigits: 2 });

  const versusLabel =
    vs === null
      ? null
      : vs.dir === 'up'
        ? t('devices.forecast.versusUp', { pct: vs.pct })
        : vs.dir === 'down'
          ? t('devices.forecast.versusDown', { pct: vs.pct })
          : t('devices.forecast.versusSame');

  const rangeSuffix =
    forecast.kwhP10 !== null && forecast.kwhP90 !== null
      ? ` · ${t('devices.forecast.range', {
          low: fmtKwh(forecast.kwhP10),
          high: fmtKwh(forecast.kwhP90),
        })}`
      : '';

  return (
    <Card>
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <Heading size="md" accessibilityRole="header">
          {t('devices.forecast.title')}
        </Heading>
        <Badge variant={CONFIDENCE_VARIANT[forecast.confidence]}>
          <BadgeText>{t(`devices.forecast.confidence.${forecast.confidence}`)}</BadgeText>
        </Badge>
      </View>

      <View className="gap-1">
        <Text size="lg" bold className="text-foreground tabular-nums">
          {t('devices.forecast.weekSummary', {
            kwh: fmtKwh(week.kwh),
            amount: formatCurrency(week.amount, locale, 'VND'),
          })}
        </Text>
        {versusLabel ? (
          <Text size="sm" className="text-muted-foreground">
            {versusLabel}
          </Text>
        ) : null}
        <Text size="xs" className="text-muted-foreground tabular-nums">
          {`${t('devices.forecast.toEnd', {
            date: formatVnDayLabel(periodEnd, locale),
            amount: formatCurrency(forecast.amount, locale, 'VND'),
            kwh: fmtKwh(forecast.kwh),
          })}${rangeSuffix}`}
        </Text>
      </View>

      <View className="gap-2">
        {forecast.nextDays.map((day) => {
          const band = forecastBand(day, max);
          const dayLabel = formatVnDayLabel(day.date, locale, {
            weekday: 'short',
            day: 'numeric',
          });
          return (
            <View key={day.date} className="flex-row items-center gap-3">
              <Text size="xs" className="text-muted-foreground w-16">
                {dayLabel}
              </Text>
              <View
                importantForAccessibility="no-hide-descendants"
                accessibilityElementsHidden
                className="bg-muted relative h-2 flex-1 rounded-full"
              >
                {band ? (
                  <>
                    <View
                      className="bg-primary/25 absolute inset-y-0 rounded-full"
                      style={{
                        left: `${band.low}%`,
                        width: `${Math.max(2, band.high - band.low)}%`,
                      }}
                    />
                    <View
                      className="bg-primary-strong absolute inset-y-0 w-1.5 rounded-full"
                      style={{ left: `${Math.min(97, band.mid)}%` }}
                    />
                  </>
                ) : null}
              </View>
              <Text size="xs" className="text-foreground w-16 text-right tabular-nums">
                {day.kwh === null
                  ? t('devices.forecast.dayMissing')
                  : t('devices.forecast.dayKwh', { kwh: fmtKwh(day.kwh) })}
              </Text>
            </View>
          );
        })}
      </View>

      <View className="flex-row flex-wrap items-center gap-4">
        <View className="flex-row items-center gap-1.5">
          <View className="bg-primary-strong h-2 w-1.5 rounded-full" />
          <Text size="xs" className="text-muted-foreground">
            {t('devices.forecast.keyExpected')}
          </Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <View className="bg-primary/25 h-2 w-4 rounded-full" />
          <Text size="xs" className="text-muted-foreground">
            {t('devices.forecast.keyRange')}
          </Text>
        </View>
      </View>

      {explain ? (
        <View className="border-border gap-2 border-t pt-3">
          <Text size="sm" bold className="text-foreground">
            {vs?.dir === 'up'
              ? t('devices.forecast.whyUp')
              : vs?.dir === 'down'
                ? t('devices.forecast.whyDown')
                : t('devices.forecast.whySame')}
          </Text>
          {forecast.method === 'model' && !explain.explainable ? (
            <Text size="xs" className="text-muted-foreground">
              {t('devices.forecast.unfit')}
            </Text>
          ) : forecast.method === 'weekday' ? (
            <Text size="xs" className="text-muted-foreground">
              {[
                t('devices.forecast.routineLine', { usual: fmtKwhDay(explain.usualKwhDay) }),
                explain.busiest && explain.busiest.kwh !== null
                  ? t('devices.forecast.busiest', {
                      date: formatVnDayLabel(explain.busiest.date, locale, {
                        weekday: 'short',
                        day: 'numeric',
                      }),
                      kwh: fmtKwhDay(explain.busiest.kwh),
                    })
                  : null,
              ]
                .filter(Boolean)
                .join(' ')}
            </Text>
          ) : explain.factors.length > 0 ? (
            <View className="gap-2">
              {explain.factors.map((factor) => {
                const up = factor.kwhDay >= 0;
                return (
                  <View key={factor.key} className="flex-row items-baseline justify-between gap-2">
                    <Text size="xs" className="text-foreground flex-1">
                      {factorText(factor, locale, t)}
                    </Text>
                    <Text size="xs" className="text-muted-foreground shrink-0 tabular-nums">
                      {t('devices.forecast.effect', {
                        sign: up ? '+' : '−',
                        kwh: fmtKwhDay(Math.abs(factor.kwhDay)),
                      })}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <Text size="xs" className="text-muted-foreground">
              {t('devices.forecast.noFactor')}
            </Text>
          )}
        </View>
      ) : null}

      {forecast.simulated ? (
        <Text size="xs" className="text-muted-foreground">
          {t('devices.forecast.simulated')}
        </Text>
      ) : null}
    </Card>
  );
}
