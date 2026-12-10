import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { Banner } from '@/components/banner';
import { DetailHeader } from '@/components/detail-header';
import { DeviceIcon } from '@/components/device-icon';
import { LineChart } from '@/components/line-chart';
import { ListGroup, ListRow } from '@/components/list-group';
import { RoundIconButton } from '@/components/round-icon-button';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon, InfoIcon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { RangeBar } from '@/features/billing/components/range-bar';
import {
  buildForecastChart,
  forecastConfidence,
  percentChange,
  sortDeviceForecasts,
} from '@/features/billing/forecast';
import {
  billForecastQuery,
  deviceForecastsQuery,
  pastBillsQuery,
  runningBillQuery,
} from '@/features/billing/queries';
import type { DeviceForecast } from '@/features/billing/schemas';
import { homeQuery } from '@/features/household/queries';
import { dailyStatsQuery } from '@/features/stats/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { errorMessage } from '@/lib/errors';
import { formatMoneyShort, formatNumber, formatVnDayLabel } from '@/lib/format';
import { showSnackbar } from '@/stores/snackbar-store';

import { DeviceForecastSheet } from './device-forecast-sheet';
import { formatSignedPercent, formatVnTime } from './format-helpers';
import { HowForecastSheet } from './how-forecast-sheet';

const CONFIDENCE_VARIANT = {
  high: 'success',
  medium: 'warning',
  low: 'secondary',
} as const;

export default function MoneyForecast() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const [howOpen, setHowOpen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<DeviceForecast | null>(null);

  const home = useQuery(homeQuery());
  const hasHome = Boolean(home.data);
  const daily = home.data?.detail === 'daily';
  const bill = useQuery(runningBillQuery());
  const forecast = useQuery(billForecastQuery());
  const past = useQuery(pastBillsQuery());
  const deviceForecasts = useQuery(deviceForecastsQuery());
  const deviceForecastData =
    deviceForecasts.data?.status === 'available' ? deviceForecasts.data.data : null;
  const dailyStats = useQuery({ ...dailyStatsQuery(daily), enabled: hasHome });

  const { refreshing, onRefresh } = usePullRefresh(
    [
      () => bill.refetch(),
      () => forecast.refetch(),
      () => past.refetch(),
      () => deviceForecasts.refetch(),
      ...(hasHome ? [() => dailyStats.refetch()] : []),
    ],
    { onError: () => showSnackbar(t('money.refreshFailed')) },
  );

  const retry = () => {
    if (home.isError) void home.refetch();
    if (bill.isError) void bill.refetch();
    if (forecast.isError) void forecast.refetch();
    if (past.isError) void past.refetch();
    if (deviceForecasts.isError) void deviceForecasts.refetch();
    if (hasHome && dailyStats.isError) void dailyStats.refetch();
  };

  const canShowHow = Boolean(bill.data && forecast.data);

  const renderBody = () => {
    if (bill.data === undefined || forecast.data === undefined) {
      const failure =
        bill.data === undefined && bill.isError
          ? bill.error
          : forecast.data === undefined && forecast.isError
            ? forecast.error
            : null;
      if (failure) return <ErrorState error={failure} onRetry={retry} />;
      if (bill.fetchStatus === 'paused' || forecast.fetchStatus === 'paused') {
        return <OfflineState />;
      }
      return <LoadingState />;
    }

    if (bill.data === null) {
      return (
        <EmptyState title={t('money.emptyTitle')} description={t('money.emptyDescription')}>
          <Button onPress={() => router.push('/settings/home')}>
            <ButtonText>{t('money.electricityInfo')}</ButtonText>
          </Button>
        </EmptyState>
      );
    }

    const running = bill.data;

    if (forecast.data === null) {
      return (
        <ScrollView
          contentContainerClassName="grow"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <EmptyState title={t('money.needSevenDays')} />
        </ScrollView>
      );
    }

    const f = forecast.data;
    const confidence = forecastConfidence(f);
    const lastBill = past.data?.[past.data.length - 1];
    const vsLast = lastBill ? percentChange(f.amount, lastBill.cost) : null;
    const hasRange = f.method === 'context' && f.amountP90 > f.amountP10;
    const chart = dailyStats.data
      ? buildForecastChart(running, f, dailyStats.data.days, lastBill, dailyStats.data.now)
      : null;
    const sortedDevices = deviceForecastData ? sortDeviceForecasts(deviceForecastData.devices) : [];

    const refreshError = bill.isError
      ? bill.error
      : forecast.isError
        ? forecast.error
        : past.isError && past.data !== undefined
          ? past.error
          : dailyStats.isError && dailyStats.data !== undefined
            ? dailyStats.error
            : null;
    const pausedWithCache =
      !refreshError &&
      (bill.fetchStatus === 'paused' || forecast.fetchStatus === 'paused') &&
      forecast.dataUpdatedAt > 0;

    return (
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerClassName="gap-4 px-4 pt-2 pb-10"
      >
        {refreshError ? <Banner tone="error">{errorMessage(refreshError, t)}</Banner> : null}
        {pausedWithCache ? (
          <Banner tone="info">
            {t('money.offlineCached', { time: formatVnTime(forecast.dataUpdatedAt, locale) })}
          </Banner>
        ) : null}

        <Card>
          <Text size="sm" className="text-muted-foreground">
            {t('money.mostLikelyOn', { date: formatVnDayLabel(f.periodEnd, locale) })}
          </Text>
          <Text size="3xl" bold className="text-foreground tabular-nums">
            {`~${formatMoneyShort(f.amount, locale)}`}
          </Text>

          {hasRange ? (
            <RangeBar
              low={f.amountP10}
              expected={f.amount}
              high={f.amountP90}
              lowLabel={formatMoneyShort(f.amountP10, locale)}
              midLabel={t('money.eightInTen')}
              highLabel={formatMoneyShort(f.amountP90, locale)}
              accessibilityLabel={t('money.rangeSummary', {
                low: formatMoneyShort(f.amountP10, locale),
                high: formatMoneyShort(f.amountP90, locale),
                kwhLow: formatNumber(Math.round(f.kwhP10), locale),
                kwhHigh: formatNumber(Math.round(f.kwhP90), locale),
              })}
            />
          ) : (
            <Text size="sm" className="text-muted-foreground tabular-nums">
              {t('money.forecastKwhTier', {
                kwh: formatNumber(Math.round(f.kwh), locale),
                tier: f.tier,
              })}
            </Text>
          )}

          <View className="flex-row flex-wrap items-center gap-2">
            {f.next ? (
              <Badge variant="warning">
                <BadgeText>
                  {f.next.probability !== null && f.next.probability < 0.95
                    ? t('money.nextTierLikely', {
                        pct: `${formatNumber(Math.round(f.next.probability * 100), locale)}%`,
                        tier: f.next.tier,
                        date: formatVnDayLabel(f.next.on, locale),
                      })
                    : t('money.nextTierAround', {
                        tier: f.next.tier,
                        date: formatVnDayLabel(f.next.on, locale),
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

            {f.simulated.length > 0 ? (
              <Badge variant="warning">
                <BadgeText>{t('money.simulated')}</BadgeText>
              </Badge>
            ) : null}
          </View>
        </Card>

        {dailyStats.data && !chart ? null : (
          <Card>
            <Text size="sm" className="text-muted-foreground font-semibold">
              {t('money.cumulativeTitle')}
            </Text>
            {(home.isError && !home.data) ||
            (dailyStats.isError && dailyStats.data === undefined) ? (
              <ErrorState
                className="flex-none p-2"
                error={dailyStats.error ?? home.error}
                onRetry={retry}
              />
            ) : dailyStats.data === undefined ? (
              <LoadingState className="flex-none p-2" />
            ) : chart ? (
              <>
                <LineChart
                  series={chart.series}
                  projected={chart.projected}
                  band={chart.band}
                  comparison={chart.comparison}
                  reference={
                    chart.reference
                      ? {
                          value: chart.reference.value,
                          label: t('money.tierLabel', { tier: chart.reference.tier }),
                          tone: 'warning',
                        }
                      : undefined
                  }
                  highlightIndex={chart.highlightIndex}
                  formatY={(value) =>
                    t('money.kwhShort', { kwh: formatNumber(Math.round(value), locale) })
                  }
                  xLabels={[
                    formatVnDayLabel(running.periodStart, locale),
                    formatVnDayLabel(running.periodEnd, locale),
                  ]}
                  accessibilityLabel={t('money.cumulativeSummary', {
                    used: formatNumber(Math.round(running.kwh), locale),
                    forecast: formatNumber(Math.round(f.kwh), locale),
                    date: formatVnDayLabel(running.periodEnd, locale),
                  })}
                />
                <View className="flex-row flex-wrap items-center gap-4 pt-1">
                  <View className="flex-row items-center gap-1.5">
                    <View className="bg-primary h-0.5 w-3 rounded-full" />
                    <Text size="xs" className="text-muted-foreground">
                      {t('money.legendActual')}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1.5">
                    <View className="border-primary h-0.5 w-3 border-t-2 border-dashed" />
                    <Text size="xs" className="text-muted-foreground">
                      {t('money.legendForecast')}
                    </Text>
                  </View>
                  {chart.comparison ? (
                    <View className="flex-row items-center gap-1.5">
                      <View className="bg-neutral h-0.5 w-3 rounded-full" />
                      <Text size="xs" className="text-muted-foreground">
                        {t('money.legendLastCycle')}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </>
            ) : null}
          </Card>
        )}

        {deviceForecasts.isPending && deviceForecasts.data === undefined ? (
          <LoadingState className="flex-none p-2" />
        ) : deviceForecasts.isError && deviceForecasts.data === undefined ? (
          <ErrorState
            className="flex-none p-2"
            error={deviceForecasts.error}
            onRetry={() => void deviceForecasts.refetch()}
          />
        ) : sortedDevices.length > 0 ? (
          <View className="gap-2">
            <Text size="xs" className="text-muted-foreground px-2 font-bold uppercase">
              {t('money.byDevice')}
            </Text>
            <ListGroup>
              {sortedDevices.map((device) => {
                const subtitle =
                  device.kwhP10 !== null && device.kwhP90 !== null
                    ? t('money.deviceRange', {
                        low: formatNumber(device.kwhP10, locale, { maximumFractionDigits: 1 }),
                        high: formatNumber(device.kwhP90, locale, { maximumFractionDigits: 1 }),
                      })
                    : t('money.kwhValue', {
                        kwh: formatNumber(device.kwh, locale, { maximumFractionDigits: 1 }),
                      });
                return (
                  <ListRow
                    key={device.deviceId}
                    size="tall"
                    leading={<DeviceIcon type={device.type} />}
                    title={device.name}
                    subtitle={subtitle}
                    value={`~${formatMoneyShort(device.amount, locale)}`}
                    onPress={() => setSelectedDevice(device)}
                  />
                );
              })}
            </ListGroup>
          </View>
        ) : null}

        <ListGroup>
          <ListRow
            testID="forecast-how-row"
            icon={InfoIcon}
            title={t('money.howTitle')}
            onPress={() => setHowOpen(true)}
          />
        </ListGroup>
      </ScrollView>
    );
  };

  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader
          title={t('money.forecastTitle')}
          backLabel={t('money.back')}
          onBack={() => router.back()}
          trailing={
            canShowHow ? (
              <RoundIconButton
                accessibilityLabel={t('money.howTitle')}
                onPress={() => setHowOpen(true)}
              >
                <Icon as={InfoIcon} size="lg" />
              </RoundIconButton>
            ) : undefined
          }
        />
      </View>
      {renderBody()}
      {bill.data && forecast.data ? (
        <HowForecastSheet
          isOpen={howOpen}
          onClose={() => setHowOpen(false)}
          bill={bill.data}
          forecast={forecast.data}
        />
      ) : null}
      <DeviceForecastSheet
        device={selectedDevice}
        periodEnd={deviceForecastData?.periodEnd ?? forecast.data?.periodEnd ?? ''}
        onClose={() => setSelectedDevice(null)}
      />
    </View>
  );
}
