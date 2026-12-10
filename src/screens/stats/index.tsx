import { useQuery } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { Banner } from '@/components/banner';
import { BarChart } from '@/components/bar-chart';
import { LineChart } from '@/components/line-chart';
import { ListGroup, ListRow } from '@/components/list-group';
import { SegmentedControl } from '@/components/segmented-control';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { homeQuery } from '@/features/household/queries';
import { peerSummary } from '@/features/stats/cohort';
import { backgroundLoad, buildDailyTrend, dayLabel } from '@/features/stats/days';
import type { PowerPoint, PowerRange } from '@/features/stats/expected';
import { cohortQuery, dailyStatsQuery, powerSeriesQuery } from '@/features/stats/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { errorMessage } from '@/lib/errors';
import { formatNumber, formatVnDayLabel, VN_TIMEZONE } from '@/lib/format';
import { AppHeader } from '@/screens/app-header';
import { showSnackbar } from '@/stores/snackbar-store';
import { useTabBarStore } from '@/stores/tab-bar-store';

import { PeersIcon, RoomsIcon, StandbyIcon, UsageIcon } from './stats-icons';

const RANGE_OPTIONS: readonly PowerRange[] = ['day', 'week', 'month', 'quarter'];

function formatPowerXLabels(
  points: readonly PowerPoint[],
  range: PowerRange,
  locale: string,
): string[] {
  if (points.length === 0) return [];
  const indices =
    points.length >= 3
      ? [0, Math.floor((points.length - 1) / 2), points.length - 1]
      : points.map((_, i) => i);
  const formatPoint = (ts: number) => {
    if (range === 'day') {
      return new Intl.DateTimeFormat(locale, {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: VN_TIMEZONE,
      }).format(ts);
    }
    return formatVnDayLabel(ts, locale, { day: 'numeric', month: 'numeric' });
  };
  return indices.map((index) => formatPoint(points[index].ts));
}

function formatSignedPercent(ratio: number, locale: string): string {
  const formatted = formatNumber(Math.abs(ratio), locale, {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  return ratio > 0 ? `+${formatted}` : ratio < 0 ? `−${formatted}` : formatted;
}

function StatsContent() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const tabBarInset = useTabBarInset();
  const reportScroll = useTabBarStore((s) => s.scrolled);
  const [range, setRange] = useState<PowerRange>('day');

  const home = useQuery(homeQuery());
  const hasHome = Boolean(home.data);
  const daily = home.data?.detail === 'daily';

  const power = useQuery({ ...powerSeriesQuery(range), enabled: hasHome && !daily });
  const dailyStats = useQuery({ ...dailyStatsQuery(daily), enabled: hasHome });
  const cohort = useQuery({ ...cohortQuery(), enabled: hasHome });

  const refreshTasks = [
    () => home.refetch(),
    () => dailyStats.refetch(),
    () => cohort.refetch(),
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
    return <LoadingState />;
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
      return primary.isPlaceholderData ? <LoadingState className="flex-none p-2" /> : null;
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
    return <LoadingState className="flex-none p-2" />;
  };
  const powerRange = power.data?.range ?? range;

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

  return (
    <ScrollView
      scrollEventThrottle={16}
      onScroll={(event) => reportScroll(event.nativeEvent.contentOffset.y)}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      contentContainerClassName="gap-3 px-4 pt-2"
    >
      {home.isError ? <Banner tone="error">{errorMessage(home.error, t)}</Banner> : null}

      {daily ? <Banner tone="info">{t('stats.dailyNote')}</Banner> : null}

      {!daily ? (
        <>
          <SegmentedControl
            value={range}
            options={RANGE_OPTIONS.map((value) => ({
              value,
              label: t(`stats.ranges.${value}`),
            }))}
            onChange={setRange}
          />
          <Card>
            <Text size="sm" className="text-muted-foreground">
              {t(`stats.power.average.${powerRange}`)}
            </Text>
            {renderPrimaryState()}
            {power.data && power.data.points.length > 0 ? (
              <>
                <View className="flex-row flex-wrap items-center gap-2">
                  <Text size="3xl" bold className="text-foreground tabular-nums">
                    {`${formatNumber(Math.round(power.data.averageWatts ?? 0), locale)} W`}
                  </Text>
                  {power.data.deltaVsUsual !== null ? (
                    <Badge variant={power.data.deltaVsUsual > 0 ? 'warning' : 'success'}>
                      <BadgeText>
                        {t('stats.power.vsUsual', {
                          pct: formatSignedPercent(power.data.deltaVsUsual, locale),
                        })}
                      </BadgeText>
                    </Badge>
                  ) : null}
                </View>

                <LineChart
                  series={power.data.points.map((p) => p.watts)}
                  comparison={
                    power.data.usual ? { values: power.data.usual, style: 'dashed' } : undefined
                  }
                  band={power.data.band ? { points: power.data.band, tone: 'neutral' } : undefined}
                  formatY={(v) => `${formatNumber(Math.round(v), locale)} W`}
                  xLabels={formatPowerXLabels(power.data.points, powerRange, locale)}
                  highlightIndex={power.data.points.length - 1}
                  accessibilityLabel={t('stats.power.chartSummary', {
                    range: t(`stats.ranges.${powerRange}`),
                    avg: formatNumber(Math.round(power.data.averageWatts ?? 0), locale),
                  })}
                />

                <View className="flex-row flex-wrap items-center gap-4">
                  <View className="flex-row items-center gap-1.5">
                    <View className="bg-primary h-1 w-3 rounded-full" />
                    <Text size="xs" className="text-muted-foreground">
                      {t(powerRange === 'day' ? 'stats.power.today' : 'stats.power.usage')}
                    </Text>
                  </View>
                  {power.data.band || power.data.usual ? (
                    <View className="flex-row items-center gap-1.5">
                      <View className="bg-neutral h-2 w-3 rounded-sm opacity-40" />
                      <Text size="xs" className="text-muted-foreground">
                        {t('stats.power.usual')}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {power.data.coarsened && powerRange === 'day' ? (
                  <Text size="xs" className="text-muted-foreground">
                    {t('stats.power.coarsened')}
                  </Text>
                ) : null}
              </>
            ) : power.data ? (
              <EmptyState
                className="flex-none p-2"
                title={t('stats.power.emptyTitle')}
                description={t('stats.power.emptyDescription')}
              />
            ) : null}
          </Card>
        </>
      ) : (
        <Card>
          <Text size="sm" className="text-muted-foreground">
            {t('stats.power.dailyAverage')}
          </Text>
          {renderPrimaryState()}
          {dailyTrend && dailyTrend.days.length > 0 ? (
            <>
              <Text size="3xl" bold className="text-foreground tabular-nums">
                {`${formatNumber(dailyTrend.total / dailyTrend.days.length, locale, {
                  maximumFractionDigits: 1,
                })} kWh`}
              </Text>
              <BarChart
                bars={dailyTrend.days.map((d, index) => ({
                  key: d.date,
                  value: d.value,
                  current: index === dailyTrend.days.length - 1,
                  label:
                    index === 0 || index === dailyTrend.days.length - 1
                      ? dayLabel(d.date, locale, { day: 'numeric', month: 'numeric' })
                      : '',
                }))}
                accessibilityLabel={t('stats.power.dailyChartSummary', {
                  count: dailyTrend.days.length,
                  avg: formatNumber(dailyTrend.total / dailyTrend.days.length, locale, {
                    maximumFractionDigits: 1,
                  }),
                })}
              />
            </>
          ) : dailyStats.data ? (
            <EmptyState className="flex-none p-2" title={t('stats.power.emptyTitle')} />
          ) : null}
        </Card>
      )}

      <ListGroup>
        <ListRow
          testID="stats-row-usage"
          icon={UsageIcon}
          title={t('stats.links.usage')}
          onPress={() => router.push('/stats/usage' as Href)}
        />
        <ListRow
          testID="stats-row-peers"
          icon={PeersIcon}
          title={t('stats.links.peers')}
          value={
            peerValue ? (
              <Text size="sm" className="text-muted-foreground">
                {peerValue}
              </Text>
            ) : undefined
          }
          onPress={() => router.push('/stats/peers' as Href)}
        />
        {!daily ? (
          <ListRow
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
            onPress={() => router.push('/stats/standby' as Href)}
          />
        ) : null}
        <ListRow
          testID="stats-row-rooms"
          icon={RoomsIcon}
          title={t('stats.links.rooms')}
          onPress={() => router.push('/stats/rooms' as Href)}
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
