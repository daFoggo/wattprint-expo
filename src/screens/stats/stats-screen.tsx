import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { devicesQuery } from '@/features/devices/queries';
import { TAB_SCREEN } from '@/components/layout/spacing';
import { Banner } from '@/components/shared/banner';
import { ActionRow, ListGroup } from '@/components/shared/list-group';
import { SegmentedControl } from '@/components/shared/segmented-control';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';
import { PreviewState } from '@/components/states/preview-state';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { selectRoomDevices, sharesRoom } from '@/features/energy/rooms';
import { homeQuery } from '@/features/household/queries';
import { peerSummary } from '@/features/energy/cohort';
import { backgroundLoad, buildDailyTrend } from '@/features/energy/days';
import { startRange, type PowerRange } from '@/features/energy/expected';
import {
  awayPeriodsQuery,
  cohortQuery,
  dailyStatsQuery,
  powerRangesQuery,
} from '@/features/energy/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { errorMessage } from '@/lib/errors';
import { formatNumber } from '@/lib/format';
import { AppHeader } from '@/screens/layout/app-header';
import { showSnackbar } from '@/stores/snackbar-store';
import { PeersIcon, RoomsIcon, StandbyIcon, UsageIcon } from '@/components/shared/icons';
import { useLocale } from '@/i18n/use-locale';

import { samplePowerSeries, sampleUsageTrend } from './preview-data';
import { DailyPowerCard, DailyPowerSkeleton } from './components/daily-power-card';
import { PowerChartCard, PowerChartSkeleton } from './components/power-chart-card';

const RANGE_OPTIONS: readonly PowerRange[] = ['day', 'week', 'month', 'quarter'];

function StatsContent() {
  const { t } = useTranslation();
  const locale = useLocale();
  const tabBarInset = useTabBarInset();
  const [selectedRange, setRange] = useState<PowerRange>();

  const home = useQuery(homeQuery());
  const hasHome = Boolean(home.data);
  const daily = home.data?.detail === 'daily';

  const power = useQuery({ ...powerRangesQuery(home.data?.id ?? ''), enabled: hasHome && !daily });
  const dailyStats = useQuery({ ...dailyStatsQuery(home.data?.id ?? '', daily), enabled: hasHome });
  const cohort = useQuery({ ...cohortQuery(home.data?.id ?? ''), enabled: hasHome });
  const away = useQuery({ ...awayPeriodsQuery(home.data?.id ?? '', daily), enabled: hasHome });
  const devices = useQuery({ ...devicesQuery(), select: selectRoomDevices, enabled: hasHome });
  // The link is named after what the screen it opens will list: rooms when two devices share one.
  const byRoom = sharesRoom(devices.data ?? []);

  const refreshTasks = [
    () => home.refetch(),
    () => dailyStats.refetch(),
    () => cohort.refetch(),
    () => away.refetch().then(() => undefined),
    () => devices.refetch(),
    ...(daily ? [] : [() => power.refetch()]),
  ];
  const { refreshing, onRefresh } = usePullRefresh(refreshTasks, {
    onError: () => showSnackbar(t('stats.refreshFailed')),
  });

  if (home.data === null) {
    return (
      <ScrollView contentContainerClassName="grow">
        <EmptyState title={t('stats.noHome')} />
        <View style={{ height: tabBarInset }} />
      </ScrollView>
    );
  }

  if (!home.data) {
    if (home.isError) {
      return <ErrorState error={home.error} onRetry={() => void home.refetch()} />;
    }
    if (home.fetchStatus === 'paused') return <OfflineState />;
  }

  const primary = daily ? dailyStats : power;
  const renderPrimaryState = () => {
    if (primary.data) {
      if (primary.isError) {
        return <Banner tone="error">{errorMessage(primary.error, t)}</Banner>;
      }
      if (primary.fetchStatus === 'paused') {
        return <Banner tone="info">{t('states.pausedTitle')}</Banner>;
      }
      return null;
    }
    if (primary.isError) {
      return (
        <ErrorState
          className="flex-none p-2"
          error={primary.error}
          onRetry={() => void primary.refetch()}
        />
      );
    }
    if (primary.fetchStatus === 'paused') return <OfflineState className="flex-none p-2" />;
    return daily ? <DailyPowerSkeleton /> : <PowerChartSkeleton />;
  };
  const powerRange =
    selectedRange ??
    startRange(
      (power.data && {
        day: power.data.day.points,
        week: power.data.week.points,
        month: power.data.month.points,
        quarter: power.data.quarter.points,
      }) ||
        {},
    );
  const powerData = power.data?.[powerRange];

  const standbyWatts =
    !daily && dailyStats.data
      ? backgroundLoad(dailyStats.data.baseline, dailyStats.data.now)
      : null;

  const peerValue =
    cohort.data && cohort.data.kwh !== null
      ? (() => {
          const summary = peerSummary(cohort.data.kwh, cohort.data);
          const pct = formatNumber(summary.pct, locale, {
            style: 'percent',
            maximumFractionDigits: 0,
          });
          return t(summary.more ? 'stats.links.peersMore' : 'stats.links.peersLess', { pct });
        })()
      : undefined;

  const dailyTrend = dailyStats.data ? buildDailyTrend(dailyStats.data.days) : null;
  const sample = daily && dailyStats.data && !dailyTrend ? sampleUsageTrend() : null;

  return (
    <ScrollView
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      contentContainerClassName={TAB_SCREEN}
    >
      {home.isError ? <Banner tone="error">{errorMessage(home.error, t)}</Banner> : null}

      {daily ? <Banner tone="info">{t('stats.dailyNote')}</Banner> : null}

      {!daily ? (
        <>
          <SegmentedControl
            value={powerRange}
            options={RANGE_OPTIONS.map((value) => ({
              value,
              label: t(`stats.ranges.${value}`),
            }))}
            onChange={setRange}
          />
          {powerData && powerData.points.length > 0 ? (
            <PowerChartCard
              data={powerData}
              range={powerRange}
              locale={locale}
              awayPeriods={away.data}
              status={renderPrimaryState()}
            />
          ) : powerData ? (
            <>
              {renderPrimaryState()}
              <PreviewState
                title={t('stats.power.emptyTitle')}
                description={t('stats.power.emptyDescription')}
              >
                <PowerChartCard
                  data={samplePowerSeries(powerRange)}
                  range={powerRange}
                  locale={locale}
                />
              </PreviewState>
            </>
          ) : (
            <Card>
              <Text size="sm" className="text-muted-foreground">
                {t(`stats.power.average.${powerRange}`)}
              </Text>
              {renderPrimaryState()}
            </Card>
          )}
        </>
      ) : dailyTrend && dailyTrend.days.length > 0 ? (
        <DailyPowerCard
          trend={dailyTrend}
          locale={locale}
          awayPeriods={away.data}
          status={renderPrimaryState()}
        />
      ) : dailyStats.data ? (
        <>
          {renderPrimaryState()}
          <PreviewState title={t('stats.power.emptyTitle')}>
            {sample ? <DailyPowerCard trend={sample} locale={locale} /> : null}
          </PreviewState>
        </>
      ) : (
        <Card>
          <Text size="sm" className="text-muted-foreground">
            {t('stats.power.dailyAverage')}
          </Text>
          {renderPrimaryState()}
        </Card>
      )}

      <ListGroup>
        <ActionRow
          testID="stats-row-usage"
          icon={UsageIcon}
          title={t('stats.links.usage')}
          onPress={() => router.push('/stats/usage')}
        />
        <ActionRow
          testID="stats-row-rooms"
          icon={RoomsIcon}
          title={t(byRoom ? 'stats.links.byRoom' : 'stats.links.rooms')}
          onPress={() => router.push('/stats/rooms')}
        />
        {!daily ? (
          <ActionRow
            testID="stats-row-standby"
            icon={StandbyIcon}
            title={t('stats.links.standby')}
            value={
              standbyWatts !== null ? (
                <Text size="sm" className="text-muted-foreground tabular-nums">
                  {`${formatNumber(Math.round(standbyWatts), locale)} W`}
                </Text>
              ) : undefined
            }
            onPress={() => router.push('/stats/standby')}
          />
        ) : null}
        <ActionRow
          testID="stats-row-peers"
          icon={PeersIcon}
          title={t('stats.links.peers')}
          subtitle={
            cohort.data === null
              ? t('stats.peers.tooSmallTitle')
              : cohort.data?.kwh === null
                ? t('stats.peers.missingMeterTitle')
                : undefined
          }
          value={
            peerValue ? (
              <Text size="sm" className="text-muted-foreground">
                {peerValue}
              </Text>
            ) : undefined
          }
          onPress={() => router.push('/stats/peers')}
        />
      </ListGroup>

      <View style={{ height: tabBarInset }} />
    </ScrollView>
  );
}

export function StatsScreen() {
  const { t } = useTranslation();
  return (
    <View className="bg-background flex-1">
      <AppHeader title={t('tabs.stats')} />
      <StatsContent />
    </View>
  );
}
