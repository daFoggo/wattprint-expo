import { useQuery } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { TAB_SCREEN } from '@/components/layout/spacing';
import { Banner } from '@/components/shared/banner';
import { BarChart } from '@/components/charts/bar-chart';
import { LineChart } from '@/components/charts/line-chart';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { SegmentedControl } from '@/components/shared/segmented-control';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { PreviewState } from '@/components/states/preview-state';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { sharesRoom } from '@/features/stats/rooms';
import { homeQuery } from '@/features/household/queries';
import type { PowerSeriesData } from '@/features/stats/api';
import { peerSummary } from '@/features/stats/cohort';
import {
  backgroundLoad,
  buildDailyTrend,
  dayLabel,
  type DailyTrendData,
} from '@/features/stats/days';
import {
  hasUnfinishedPowerBucket,
  startRange,
  type PowerPoint,
  type PowerRange,
} from '@/features/stats/expected';
import {
  cohortQuery,
  dailyStatsQuery,
  powerRangesQuery,
  roomDevicesQuery,
} from '@/features/stats/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { errorMessage } from '@/lib/errors';
import { formatNumber, formatVnDayLabel, VN_TIMEZONE } from '@/lib/format';
import { AppHeader } from '@/shell/app-header';
import { showSnackbar } from '@/stores/snackbar-store';

import { SAMPLE_POWER_SERIES, SAMPLE_USAGE_TREND } from './sample';
import {
  PeersIcon,
  RoomsIcon,
  StandbyIcon,
  UsageIcon,
} from '@/screens/stats/components/stats-icons';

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

type PowerChartCardProps = {
  data: PowerSeriesData;
  range: PowerRange;
  locale: string;
  status?: ReactNode;
};

function PowerChartCard({ data, range, locale, status }: PowerChartCardProps) {
  const { t } = useTranslation();
  const unfinished = hasUnfinishedPowerBucket(range, data.points, data.now);
  const values = data.points.map((point) => point.watts);
  const dashedTail = unfinished && values.length > 1;

  return (
    <Card>
      <Text size="sm" className="text-muted-foreground">
        {t(`stats.power.average.${range}`)}
      </Text>
      {status}
      <View className="flex-row flex-wrap items-center gap-2">
        <Text size="3xl" bold className="text-primary-strong tabular-nums">
          {`${formatNumber(Math.round(data.averageWatts ?? 0), locale)} W`}
        </Text>
        {data.deltaVsUsual !== null ? (
          <Badge variant={data.deltaVsUsual > 0 ? 'warning' : 'success'}>
            <BadgeText>
              {t('stats.power.vsUsual', {
                pct: formatSignedPercent(data.deltaVsUsual, locale),
              })}
            </BadgeText>
          </Badge>
        ) : null}
      </View>

      <LineChart
        series={dashedTail ? values.slice(0, -1) : values}
        projected={
          dashedTail
            ? values.map((value, index) => (index >= values.length - 2 ? value : null))
            : undefined
        }
        comparison={data.usual ? { values: data.usual, style: 'dashed' } : undefined}
        formatY={(v) => `${formatNumber(Math.round(v), locale)} W`}
        xLabels={formatPowerXLabels(data.points, range, locale)}
        highlightIndex={data.points.length - 1}
        accessibilityLabel={t('stats.power.chartSummary', {
          range: t(`stats.ranges.${range}`),
          avg: formatNumber(Math.round(data.averageWatts ?? 0), locale),
        })}
      />

      <View className="flex-row flex-wrap items-center gap-4">
        <View className="flex-row items-center gap-2">
          <View className="bg-primary h-1 w-3 rounded-full" />
          <Text size="xs" className="text-muted-foreground">
            {t(range === 'day' ? 'stats.power.today' : 'stats.power.usage')}
          </Text>
        </View>
        {data.usual ? (
          <View className="flex-row items-center gap-2">
            <View className="bg-neutral h-2 w-3 rounded-sm opacity-40" />
            <Text size="xs" className="text-muted-foreground">
              {t('stats.power.usual')}
            </Text>
          </View>
        ) : null}
      </View>

      {data.coarsened && range === 'day' ? (
        <Text size="xs" className="text-muted-foreground">
          {t('stats.power.coarsened')}
        </Text>
      ) : null}
    </Card>
  );
}

/** Inside the power card, under its label: average, chart, x labels and legend. */
function PowerChartSkeleton() {
  return (
    <Skeleton className="gap-3">
      <Bone className="h-[42px] w-28" />
      <View className="gap-2">
        <Bone className="h-40 rounded-2xl" />
        <Bone className="h-4" />
      </View>
      <Bone className="h-4 w-32" />
    </Skeleton>
  );
}

type DailyPowerCardProps = {
  trend: DailyTrendData;
  locale: string;
  status?: ReactNode;
};

function DailyPowerCard({ trend, locale, status }: DailyPowerCardProps) {
  const { t } = useTranslation();

  return (
    <Card>
      <Text size="sm" className="text-muted-foreground">
        {t('stats.power.dailyAverage')}
      </Text>
      {status}
      <Text size="3xl" bold className="text-primary-strong tabular-nums">
        {`${formatNumber(trend.total / trend.days.length, locale, {
          maximumFractionDigits: 1,
        })} kWh`}
      </Text>
      <BarChart
        bars={trend.days.map((d, index) => ({
          key: d.date,
          value: d.value,
          current: index === trend.days.length - 1,
          label:
            index === 0 || index === trend.days.length - 1
              ? dayLabel(d.date, locale, { day: 'numeric', month: 'numeric' })
              : '',
        }))}
        accessibilityLabel={t('stats.power.dailyChartSummary', {
          count: trend.days.length,
          avg: formatNumber(trend.total / trend.days.length, locale, {
            maximumFractionDigits: 1,
          }),
        })}
      />
    </Card>
  );
}

/** Inside the daily card, under its label: average, bars and their labels. */
function DailyPowerSkeleton() {
  return (
    <Skeleton className="gap-3">
      <Bone className="h-[42px] w-28" />
      <View className="gap-2">
        <Bone className="h-32 rounded-2xl" />
        <Bone className="h-4" />
      </View>
    </Skeleton>
  );
}

function StatsContent() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const tabBarInset = useTabBarInset();
  const [selectedRange, setRange] = useState<PowerRange>();

  const home = useQuery(homeQuery());
  const hasHome = Boolean(home.data);
  const daily = home.data?.detail === 'daily';

  const power = useQuery({ ...powerRangesQuery(home.data?.id ?? ''), enabled: hasHome && !daily });
  const dailyStats = useQuery({ ...dailyStatsQuery(daily), enabled: hasHome });
  const cohort = useQuery({ ...cohortQuery(), enabled: hasHome });
  const devices = useQuery({ ...roomDevicesQuery(), enabled: hasHome });
  // The link is named after what the screen it opens will list: rooms when two devices share one.
  const byRoom = sharesRoom(devices.data ?? []);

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
                  data={SAMPLE_POWER_SERIES[powerRange]}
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
        <DailyPowerCard trend={dailyTrend} locale={locale} status={renderPrimaryState()} />
      ) : dailyStats.data ? (
        <>
          {renderPrimaryState()}
          <PreviewState title={t('stats.power.emptyTitle')}>
            <DailyPowerCard trend={SAMPLE_USAGE_TREND} locale={locale} />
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
        <ListRow
          testID="stats-row-usage"
          icon={UsageIcon}
          title={t('stats.links.usage')}
          onPress={() => router.push('/stats/usage' as Href)}
        />
        <ListRow
          testID="stats-row-rooms"
          icon={RoomsIcon}
          title={t(byRoom ? 'stats.links.byRoom' : 'stats.links.rooms')}
          onPress={() => router.push('/stats/rooms' as Href)}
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
          onPress={() => router.push('/stats/peers' as Href)}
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
