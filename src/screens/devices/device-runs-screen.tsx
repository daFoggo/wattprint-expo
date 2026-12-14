import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { SCREEN } from '@/components/layout/spacing';
import { SectionLabel } from '@/components/shared/section-label';
import { Banner } from '@/components/shared/banner';
import { DetailHeader } from '@/components/layout/detail-header';
import { LineChart } from '@/components/charts/line-chart';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { DeviceNotFound } from '@/features/devices/components/device-not-found';
import {
  buildPowerChartData,
  cycleDurationMinutes,
  sortCyclesNewestFirst,
} from '@/features/devices/power-runs';
import { isDeviceNotFound, isUnmatchedDevice } from '@/features/devices/device-helpers';
import { deviceQuery } from '@/features/devices/queries';
import { homeQuery } from '@/features/household/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { errorMessage } from '@/lib/errors';
import { formatNumber, formatVnTime } from '@/lib/format';
import { showSnackbar } from '@/stores/snackbar-store';

export type DeviceRunsScreenProps = {
  deviceId: string;
};

/** The runs on their way: the power chart under its title, then the list of runs. */
function RunsSkeleton() {
  const { t } = useTranslation();
  return (
    <View className={SCREEN}>
      <Card>
        <View className="gap-1">
          <Heading size="md" accessibilityRole="header">
            {t('devices.runs.chartTitle')}
          </Heading>
          <Text size="xs" className="text-muted-foreground">
            {t('devices.runs.chartSubtitle')}
          </Text>
        </View>
        <Skeleton className="gap-2">
          <Bone className="h-40 rounded-2xl" />
          <Bone className="h-4" />
        </Skeleton>
      </Card>

      <Skeleton className="px-2 pt-2">
        <Bone className="h-5 w-24" />
      </Skeleton>

      <Skeleton>
        <ListGroup>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} className="min-h-14 flex-row items-center gap-3 px-4 py-2">
              <View className="flex-1 gap-1">
                <Bone className="h-6 w-32" />
                <Bone className="h-5 w-20" />
              </View>
              <Bone className="h-6 w-16" />
            </View>
          ))}
        </ListGroup>
      </Skeleton>
    </View>
  );
}

export function DeviceRunsScreen({ deviceId }: DeviceRunsScreenProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;

  const home = useQuery(homeQuery());
  const hasId = deviceId.length > 0;
  const hasHome = Boolean(home.data);
  const homeDaily = home.data?.detail === 'daily';
  const enabled = hasId && hasHome && !homeDaily;
  const detail = useQuery({ ...deviceQuery(deviceId), enabled });

  const queries = [home, detail];
  const failed = queries.filter((query) => query.isError);
  const retry = () => {
    for (const query of failed) void query.refetch();
  };

  const pullRefresh = usePullRefresh([() => detail.refetch()], {
    onError: () => showSnackbar(t('devices.refreshFailed')),
  });

  if (
    homeDaily ||
    (detail.data !== undefined && !isUnmatchedDevice(detail.data) && detail.data.on === null)
  ) {
    return (
      <View className="bg-background flex-1">
        <View className="px-4">
          <DetailHeader
            title={t('devices.runs.title')}
            backLabel={t('devices.back')}
            onBack={() => router.back()}
          />
        </View>
        <EmptyState
          title={t('devices.runs.dailyTitle')}
          description={t('devices.runs.dailyDescription')}
        >
          <Button variant="outline" onPress={() => router.back()}>
            <ButtonText>{t('devices.back')}</ButtonText>
          </Button>
        </EmptyState>
      </View>
    );
  }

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
            title={t('devices.runs.title')}
            backLabel={t('devices.back')}
            onBack={() => router.back()}
          />
        </View>
        {failure ? (
          <ErrorState error={failure.error} onRetry={retry} />
        ) : paused ? (
          <OfflineState />
        ) : (
          <RunsSkeleton />
        )}
      </View>
    );
  }

  const device = detail.data;
  const chart = buildPowerChartData(device.power, device.cycles);
  const cycles = sortCyclesNewestFirst(device.cycles);
  const lastStepMs = device.power[device.power.length - 1]?.ts ?? 0;

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const rem = minutes % 60;
    return hours > 0
      ? t('devices.runs.durationHours', { hours, minutes: rem })
      : t('devices.runs.durationMinutes', { minutes: rem });
  };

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
          <View className="gap-1">
            <Heading size="md" accessibilityRole="header">
              {t('devices.runs.chartTitle')}
            </Heading>
            <Text size="xs" className="text-muted-foreground">
              {t('devices.runs.chartSubtitle')}
            </Text>
          </View>
          {chart.series.length > 0 ? (
            <LineChart
              series={chart.series}
              band={
                device.cycles.length > 0 ? { points: chart.bandPoints, tone: 'primary' } : undefined
              }
              formatY={(value) => `${formatNumber(Math.round(value), locale)} W`}
              xLabels={chart.xLabelIndices.map((index) =>
                formatVnTime(device.power[index].ts, locale),
              )}
              accessibilityLabel={t('devices.runs.chartAccessibility', {
                name: device.name,
                peak: formatNumber(Math.round(chart.maxWatts), locale),
                count: device.cycles.length,
              })}
            />
          ) : (
            <EmptyState className="flex-none p-2" title={t('devices.runs.noPower')} />
          )}
        </Card>

        <SectionLabel>{t('devices.runs.listTitle', { count: cycles.length })}</SectionLabel>

        {cycles.length === 0 ? (
          <Card>
            <EmptyState className="flex-none p-2" title={t('devices.runs.emptyList')} />
          </Card>
        ) : (
          <ListGroup>
            {cycles.map((cycle) => {
              const startLabel = formatVnTime(cycle.start, locale);
              const title =
                cycle.end === null
                  ? t('devices.runs.timeStarted', { start: startLabel })
                  : t('devices.runs.timeRange', {
                      start: startLabel,
                      end: formatVnTime(cycle.end, locale),
                    });
              const subtitle =
                cycle.end === null
                  ? t('devices.runs.runningNow')
                  : formatDuration(cycleDurationMinutes(cycle, lastStepMs || cycle.start));
              const kwhText = t('devices.stats.kwh', {
                kwh: formatNumber(cycle.kwh, locale, { maximumFractionDigits: 2 }),
              });
              return (
                <ListRow key={cycle.start} title={title} subtitle={subtitle} value={kwhText} />
              );
            })}
          </ListGroup>
        )}
      </ScrollView>
    </View>
  );
}
