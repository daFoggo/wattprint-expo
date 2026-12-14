import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { SCREEN } from '@/components/layout/spacing';
import { Banner } from '@/components/shared/banner';
import { BarChart } from '@/components/charts/bar-chart';
import { DetailHeader } from '@/components/layout/detail-header';
import { DeviceIcon } from '@/components/shared/device-icon';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Heading } from '@/components/ui/heading';
import { AlertCircleIcon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { DeviceAnomalyAlerts } from '@/features/alerts/components/device-anomaly-alerts';
import { deviceAlertsQuery, watchesQuery } from '@/features/alerts/queries';
import { currentBillQuery, deviceForecastsQuery } from '@/features/billing/queries';
import { DeviceForecastCard } from '@/features/devices/components/device-forecast-card';
import { DeviceNotFound } from '@/features/devices/components/device-not-found';
import { DeviceTipCard } from '@/features/devices/components/device-tip-card';
import { buildDeviceDailyBars, deviceMonthDays } from '@/features/devices/forecast-math';
import { formatVnTime } from '@/features/devices/power-runs';
import { annualDeviceCost, isDeviceNotFound, isUnmatchedDevice } from '@/features/devices/pricing';
import { deviceQuery, devicesQuery } from '@/features/devices/queries';
import type { Device } from '@/features/devices/schemas';
import { homeQuery } from '@/features/household/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { errorMessage } from '@/lib/errors';
import { formatCurrency, formatNumber, formatVnDayLabel } from '@/lib/format';
import { pricePerKwh } from '@/lib/pricing';
import { AddWatchSheet } from '@/shell/add-watch-sheet';
import { DeviceAlertOptions } from '@/screens/devices/components/device-alert-options';
import { showSnackbar } from '@/stores/snackbar-store';

export type DeviceDetailScreenProps = {
  deviceId: string;
};

/** The device's page on its way. A device already in the list names itself at once. */
function DetailSkeleton({
  summary,
  daily,
  watch,
}: {
  summary?: Device;
  daily: boolean;
  watch: boolean;
}) {
  const { t } = useTranslation();
  const stats = daily
    ? [t('devices.stats.period')]
    : [t('devices.stats.avgOn'), t('devices.stats.period')];

  return (
    <View className={SCREEN}>
      <Card>
        <View className="flex-row items-center gap-4">
          {summary ? (
            <>
              <DeviceIcon type={summary.catalogType ?? summary.type} size="lg" />
              <View className="min-w-0 flex-1 gap-1">
                <Heading size="xl" accessibilityRole="header">
                  {summary.name}
                </Heading>
                {summary.room ? (
                  <Text size="sm" className="text-muted-foreground">
                    {summary.room}
                  </Text>
                ) : null}
              </View>
            </>
          ) : (
            <Skeleton className="flex-1 flex-row items-center gap-4">
              <Bone className="size-20 rounded-2xl" />
              <View className="flex-1 gap-2">
                <Bone className="h-7 w-2/3" />
                <Bone className="h-5 w-1/3" />
              </View>
            </Skeleton>
          )}
        </View>
      </Card>

      {watch ? (
        <ListGroup>
          <ListRow
            icon={AlertCircleIcon}
            title={t('alerts.device.title')}
            trailing="chevron"
            value={
              <Skeleton>
                <Bone className="h-5 w-16" />
              </Skeleton>
            }
          />
        </ListGroup>
      ) : null}

      <View className="flex-row gap-3">
        {stats.map((label) => (
          <Card key={label} size="sm" className="flex-1">
            <Text size="xs" className="text-muted-foreground">
              {label}
            </Text>
            <Skeleton className="gap-3">
              <Bone className="h-7 w-2/3" />
              <Bone className="h-4" />
            </Skeleton>
          </Card>
        ))}
      </View>

      <Card>
        <View className="gap-1">
          <Heading size="md" accessibilityRole="header">
            {t('devices.dailyChart.title')}
          </Heading>
          <Skeleton>
            <Bone className="h-4 w-40" />
          </Skeleton>
        </View>
        <Skeleton className="gap-3">
          <Bone className="h-32 rounded-2xl" />
          <Bone className="h-4" />
        </Skeleton>
      </Card>

      {!daily ? (
        <ListGroup>
          <View className="min-h-14 flex-row items-center gap-3 px-4 py-2">
            <View className="flex-1 gap-1">
              <Text size="md" className="text-foreground font-semibold">
                {t('devices.runs.rowTitle')}
              </Text>
              <Skeleton>
                <Bone className="h-5 w-24" />
              </Skeleton>
            </View>
          </View>
        </ListGroup>
      ) : null}
    </View>
  );
}

/** The forecast card on its way: verdict, week summary, seven bars and their key. */
function DeviceForecastSkeleton() {
  const { t } = useTranslation();
  return (
    <Card>
      <Heading size="md" accessibilityRole="header">
        {t('devices.forecast.title')}
      </Heading>
      <Skeleton className="gap-3">
        <View className="gap-1">
          <Bone className="h-7 w-3/4" />
          <Bone className="h-5 w-1/2" />
          <Bone className="h-4" />
        </View>
        <View className="flex-row gap-2">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <View key={i} className="flex-1 items-center gap-1">
              <Bone className="h-4 w-full" />
              <Bone className="h-24 w-6 rounded-lg" />
              <Bone className="h-4 w-full" />
            </View>
          ))}
        </View>
        <Bone className="h-4 w-48" />
      </Skeleton>
    </Card>
  );
}

export function DeviceDetailScreen({ deviceId }: DeviceDetailScreenProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;

  const home = useQuery(homeQuery());
  const hasId = deviceId.length > 0;
  const hasHome = Boolean(home.data);
  const enabled = hasId && hasHome;
  const detail = useQuery({ ...deviceQuery(deviceId), enabled });
  const forecasts = useQuery({ ...deviceForecastsQuery(), enabled });
  const devices = useQuery({ ...devicesQuery(), enabled });
  const bill = useQuery({ ...currentBillQuery(), enabled });

  const [alertSheet, setAlertSheet] = useState<'options' | 'add' | null>(null);
  const canWrite = Boolean(home.data && home.data.role !== 'viewer');
  // Daily-only access still gets daily kWh/cost watches; on/off events need live readings (web Watches tile).
  const canWatchDevice = Boolean(canWrite && detail.data && !isUnmatchedDevice(detail.data));
  const canSetEvents = canWatchDevice && detail.data?.on != null && home.data?.detail !== 'daily';
  const anomaly = useQuery({
    ...deviceAlertsQuery(home.data?.id ?? '', deviceId),
    enabled: enabled && Boolean(detail.data),
  });
  const watches = useQuery({ ...watchesQuery(home.data?.id ?? ''), enabled: canWatchDevice });

  const queries = [home, detail];
  const failed = queries.filter((query) => query.isError);
  const retry = () => {
    for (const query of failed) void query.refetch();
  };

  const pullRefresh = usePullRefresh(
    [
      () => detail.refetch(),
      () => forecasts.refetch(),
      () => devices.refetch(),
      () => bill.refetch(),
      ...(detail.data ? [() => anomaly.refetch()] : []),
      ...(canWatchDevice ? [() => watches.refetch()] : []),
    ],
    { onError: () => showSnackbar(t('devices.refreshFailed')) },
  );

  const cachedSummary = devices.data?.find((item) => item.id === deviceId);

  if (!hasId || (detail.isError && isDeviceNotFound(detail.error))) {
    return (
      <DeviceNotFound
        onBack={() => router.back()}
        onBackToList={() => router.replace('/devices')}
      />
    );
  }

  if (!home.data || !detail.data) {
    const failure = failed.find((query) => query.data === undefined);
    const paused = queries.some(
      (query) => query.data === undefined && query.fetchStatus === 'paused',
    );
    return (
      <View className="bg-background flex-1">
        <View className="px-4">
          <DetailHeader
            title={cachedSummary?.name}
            backLabel={t('devices.back')}
            onBack={() => router.back()}
          />
        </View>
        {failure ? (
          <ErrorState error={failure.error} onRetry={retry} />
        ) : paused ? (
          <OfflineState />
        ) : (
          <DetailSkeleton
            summary={cachedSummary}
            daily={home.data?.detail === 'daily'}
            watch={canWrite && !(cachedSummary && isUnmatchedDevice(cachedSummary))}
          />
        )}
      </View>
    );
  }

  const device = detail.data;
  const unmatched = isUnmatchedDevice(device);
  const daily = home.data?.detail === 'daily' || (!unmatched && device.on === null);
  const activeWatches = watches.data?.filter(
    (watch) => watch.deviceId === device.id && watch.status === 'active',
  ).length;
  const forecastData = forecasts.data?.status === 'available' ? forecasts.data.data : null;
  const forecastUnavailableReason =
    forecasts.data?.status === 'unavailable' ? forecasts.data.reason : null;
  const myForecast = forecastData?.devices.find((item) => item.deviceId === device.id) ?? null;
  const firstAdvice = myForecast?.advice[0];

  const rate = bill.isSuccess ? pricePerKwh(bill.data) : null;
  const periodMoney = rate !== null ? formatCurrency(device.periodKwh * rate, locale, 'VND') : null;
  const periodKwhText = t('devices.stats.kwh', {
    kwh: formatNumber(device.periodKwh, locale, { maximumFractionDigits: 1 }),
  });

  const bars = buildDeviceDailyBars(device.days, myForecast?.nextDays);
  const actualDays = deviceMonthDays(device.days);
  const actualCount = actualDays.length;
  const projectedCount = Math.max(0, bars.length - actualCount);
  const firstActualDate = actualDays[0]?.date;
  const lastActualDate = actualDays.at(-1)?.date;
  const lastForecastDate = bars.at(-1)?.key.replace('forecast-', '');

  const dailyChartAccessibility =
    projectedCount > 0
      ? t('devices.dailyChart.accessibilityWithForecast', {
          name: device.name,
          days: actualCount,
          forecast: projectedCount,
        })
      : t('devices.dailyChart.accessibility', { name: device.name, days: actualCount });

  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader
          title={device.name}
          backLabel={t('devices.back')}
          onBack={() => router.back()}
        />
      </View>
      <ScrollView
        className="flex-1"
        contentContainerClassName={SCREEN}
        refreshControl={
          <RefreshControl refreshing={pullRefresh.refreshing} onRefresh={pullRefresh.onRefresh} />
        }
      >
        {detail.isError ? <Banner tone="error">{errorMessage(detail.error, t)}</Banner> : null}

        {detail.fetchStatus === 'paused' && detail.dataUpdatedAt > 0 ? (
          <Banner tone="info">
            {t('devices.offlineCached', {
              time: formatVnTime(detail.dataUpdatedAt, locale),
            })}
          </Banner>
        ) : null}

        <Card>
          <View className="flex-row items-center gap-4">
            <DeviceIcon type={device.catalogType} size="lg" />
            <View className="min-w-0 flex-1 gap-2">
              <Heading size="xl" accessibilityRole="header">
                {device.name}
              </Heading>
              <View className="flex-row flex-wrap items-center gap-2">
                {device.room ? (
                  <Text size="sm" className="text-muted-foreground">
                    {device.room}
                  </Text>
                ) : null}
                {!daily && device.on !== null ? (
                  <Badge variant={device.on ? 'success' : 'secondary'}>
                    <BadgeText>
                      {device.on
                        ? device.watts !== null
                          ? t('devices.badgeOnWatts', {
                              watts: formatNumber(Math.round(device.watts), locale),
                            })
                          : t('devices.badgeOn')
                        : t('devices.badgeOff')}
                    </BadgeText>
                  </Badge>
                ) : null}
              </View>
            </View>
          </View>
        </Card>

        {canWatchDevice ? (
          <ListGroup>
            <ListRow
              icon={AlertCircleIcon}
              title={t('alerts.device.title')}
              subtitle={
                activeWatches === undefined
                  ? undefined
                  : t('alerts.device.active', { count: activeWatches })
              }
              onPress={() => setAlertSheet(canSetEvents ? 'options' : 'add')}
            />
          </ListGroup>
        ) : null}

        <DeviceAnomalyAlerts
          alerts={anomaly.data ?? []}
          homeId={home.data.id}
          daily={daily}
          canWrite={canWrite}
        />
        {anomaly.isError ? <Banner tone="error">{t('alerts.loadFailed')}</Banner> : null}
        {daily ? <Banner tone="info">{t('devices.dailyNote')}</Banner> : null}

        <View className="flex-row gap-3">
          {!daily ? (
            <Card size="sm" className="flex-1">
              <Text size="xs" className="text-muted-foreground">
                {t('devices.stats.avgOn')}
              </Text>
              <Text size="xl" bold className="text-foreground tabular-nums">
                {`${formatNumber(Math.round(device.avgOnW), locale)} W`}
              </Text>
              <Text size="xs" className="text-muted-foreground tabular-nums">
                {device.typicalW !== null
                  ? t('devices.stats.typical', {
                      watts: formatNumber(Math.round(device.typicalW), locale),
                    })
                  : t('devices.stats.peak', {
                      watts: formatNumber(Math.round(device.peakW), locale),
                    })}
              </Text>
            </Card>
          ) : null}

          <Card size="sm" className="flex-1">
            <Text size="xs" className="text-muted-foreground">
              {t('devices.stats.period')}
            </Text>
            <Text size="xl" bold className="text-foreground tabular-nums">
              {periodMoney ?? periodKwhText}
            </Text>
            <Text size="xs" className="text-muted-foreground tabular-nums">
              {periodMoney
                ? `${t('devices.stats.homeShare', { pct: Math.round(device.homeShare * 100) })} · ${periodKwhText}`
                : t('devices.stats.homeShare', { pct: Math.round(device.homeShare * 100) })}
            </Text>
            {rate !== null ? (
              <Text size="xs" className="text-muted-foreground tabular-nums">
                {t('devices.stats.annual', {
                  amount: formatCurrency(
                    annualDeviceCost(device.periodKwh, rate, detail.dataUpdatedAt),
                    locale,
                    'VND',
                  ),
                })}
              </Text>
            ) : null}
          </Card>
        </View>

        <Card>
          <View className="gap-1">
            <Heading size="md" accessibilityRole="header">
              {t('devices.dailyChart.title')}
            </Heading>
            <Text size="xs" className="text-muted-foreground">
              {projectedCount > 0
                ? t('devices.dailyChart.withForecast')
                : t('devices.dailyChart.actualOnly')}
            </Text>
          </View>
          {bars.length > 0 ? (
            <>
              <BarChart variant="actual" bars={bars} accessibilityLabel={dailyChartAccessibility} />
              <View className="flex-row justify-between gap-2">
                {firstActualDate ? (
                  <Text size="xs" className="text-muted-foreground tabular-nums">
                    {formatVnDayLabel(firstActualDate, locale)}
                  </Text>
                ) : null}
                {lastActualDate && projectedCount > 0 ? (
                  <Text size="xs" className="text-muted-foreground">
                    {formatVnDayLabel(lastActualDate, locale)}
                  </Text>
                ) : null}
                {projectedCount > 0 && lastForecastDate ? (
                  <Text size="xs" className="text-primary-strong tabular-nums">
                    {formatVnDayLabel(lastForecastDate, locale)}
                  </Text>
                ) : lastActualDate ? (
                  <Text size="xs" className="text-muted-foreground tabular-nums">
                    {formatVnDayLabel(lastActualDate, locale)}
                  </Text>
                ) : null}
              </View>
            </>
          ) : (
            <EmptyState className="flex-none p-2" title={t('devices.dailyChart.empty')} />
          )}
        </Card>

        {!daily ? (
          <ListGroup>
            <ListRow
              testID="device-runs-row"
              title={t('devices.runs.rowTitle')}
              subtitle={t('devices.runs.count', { count: device.cycles.length })}
              onPress={() =>
                router.push({ pathname: '/devices/[id]/runs', params: { id: device.id } })
              }
            />
          </ListGroup>
        ) : null}

        {forecasts.isPending ? (
          <DeviceForecastSkeleton />
        ) : forecasts.isError ? (
          <Banner tone="error">{errorMessage(forecasts.error, t)}</Banner>
        ) : myForecast && forecastData ? (
          <DeviceForecastCard forecast={myForecast} periodEnd={forecastData.periodEnd} />
        ) : forecastUnavailableReason && !unmatched ? (
          <Card size="sm">
            <Text size="sm" className="text-muted-foreground">
              {forecastUnavailableReason === 'forecast_unavailable'
                ? t('devices.forecast.unavailable')
                : forecastUnavailableReason === 'tariff_not_found'
                  ? t('devices.forecast.noTariff')
                  : t('devices.forecast.noHome')}
            </Text>
          </Card>
        ) : null}

        <DeviceTipCard
          catalogType={device.catalogType}
          fallbackTip={device.tip}
          advice={myForecast?.advice}
        >
          <Button
            variant="secondary"
            onPress={() =>
              router.push(
                firstAdvice
                  ? {
                      pathname: '/plan/new',
                      params: { add: `${device.id}.${firstAdvice.key}` },
                    }
                  : '/plan/new',
              )
            }
          >
            <ButtonText>{t('plan.addDevice')}</ButtonText>
          </Button>
        </DeviceTipCard>
      </ScrollView>
      {canWatchDevice && alertSheet === 'add' ? (
        <AddWatchSheet
          key={device.id}
          initialDevice={device}
          home={home.data}
          onClose={() => setAlertSheet(null)}
        />
      ) : null}
      {canSetEvents && alertSheet === 'options' ? (
        <DeviceAlertOptions
          home={home.data}
          device={device}
          watches={watches.data}
          onClose={() => setAlertSheet(null)}
          onAdd={() => setAlertSheet('add')}
        />
      ) : null}
    </View>
  );
}
