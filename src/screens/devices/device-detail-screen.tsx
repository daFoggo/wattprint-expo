import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { SCREEN } from '@/components/layout/spacing';
import { Banner } from '@/components/shared/banner';
import { DetailScreen } from '@/components/layout/detail-screen';
import { DeviceIcon } from '@/components/shared/device-icon';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { ErrorState } from '@/components/states/error-state';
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
import { DeviceForecastCard } from '@/screens/devices/components/device-forecast-card';
import { DeviceNotFound } from '@/features/devices/components/device-not-found';
import { DeviceTipCard } from '@/screens/devices/components/device-tip-card';
import { isDeviceNotFound, isUnmatchedDevice } from '@/features/devices/device-helpers';
import { deviceQuery, devicesKeys } from '@/features/devices/queries';
import type { Device } from '@/features/devices/schemas';
import { homeQuery } from '@/features/household/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { errorMessage } from '@/lib/errors';
import { formatNumber, formatVnTime } from '@/lib/format';
import { pricePerKwh } from '@/lib/pricing';
import { AddWatchSheet } from '@/shell/add-watch-sheet';
import { DeviceAlertOptions } from '@/screens/devices/components/device-alert-options';
import { showSnackbar } from '@/stores/snackbar-store';

import { DetailSkeleton, DeviceForecastSkeleton } from './components/device-detail-skeleton';
import { DeviceDailyChart } from './components/device-daily-chart';
import { DeviceStatsCards } from './components/device-stats-cards';

type DeviceDetailScreenProps = {
  deviceId: string;
};

/** The device's page on its way. A device already in the list names itself at once. */
export function DeviceDetailScreen({ deviceId }: DeviceDetailScreenProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;

  const home = useQuery(homeQuery());
  const hasId = deviceId.length > 0;
  const hasHome = Boolean(home.data);
  const enabled = hasId && hasHome;
  const detail = useQuery({ ...deviceQuery(deviceId), enabled });
  const forecasts = useQuery({ ...deviceForecastsQuery(), enabled });
  const queryClient = useQueryClient();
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
      () => bill.refetch(),
      ...(detail.data ? [() => anomaly.refetch()] : []),
      ...(canWatchDevice ? [() => watches.refetch()] : []),
    ],
    { onError: () => showSnackbar(t('devices.refreshFailed')) },
  );

  const cachedSummary = queryClient
    .getQueryData<Device[]>(devicesKeys.list)
    ?.find((item) => item.id === deviceId);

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
      <DetailScreen
        title={cachedSummary?.name}
        backLabel={t('devices.back')}
        onBack={() => router.back()}
      >
        {failure ? (
          <ErrorState error={failure.error} onRetry={retry} />
        ) : paused ? (
          <OfflineState />
        ) : (
          <DetailSkeleton
            summary={cachedSummary}
            granularity={home.data?.detail === 'daily' ? 'daily' : 'hourly'}
            watchAction={
              canWrite && !(cachedSummary && isUnmatchedDevice(cachedSummary))
                ? 'visible'
                : 'hidden'
            }
          />
        )}
      </DetailScreen>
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

  return (
    <DetailScreen title={device.name} backLabel={t('devices.back')} onBack={() => router.back()}>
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

        <DeviceStatsCards
          device={device}
          granularity={daily ? 'daily' : 'hourly'}
          price={bill.isSuccess ? pricePerKwh(bill.data) : null}
          updatedAt={detail.dataUpdatedAt}
        />
        <DeviceDailyChart device={device} forecastDays={myForecast?.nextDays} />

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
    </DetailScreen>
  );
}
