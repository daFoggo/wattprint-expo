import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/shared/banner';
import { DetailHeader } from '@/components/layout/detail-header';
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
import { currentBillQuery } from '@/features/billing/queries';
import { homeQuery } from '@/features/household/queries';
import {
  buildCycleComparison,
  buildDailyTrend,
  comparePeriods,
  dayLabel,
  type CycleComparison,
  type DailyTrendData,
  type PeriodPair,
} from '@/features/stats/days';
import { dailyStatsQuery } from '@/features/stats/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { errorMessage } from '@/lib/errors';
import { formatNumber, vnDayKey } from '@/lib/format';
import { showSnackbar } from '@/stores/snackbar-store';

import { SAMPLE_USAGE_CYCLE, SAMPLE_USAGE_TREND, SAMPLE_USAGE_WEEK } from './sample';

type UsageMode = 'day' | 'week' | 'cycle';
const MODES: readonly UsageMode[] = ['day', 'week', 'cycle'];

function signedPercent(ratio: number, locale: string): string {
  const formatted = formatNumber(Math.abs(ratio), locale, {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  return ratio > 0 ? `+${formatted}` : ratio < 0 ? `−${formatted}` : formatted;
}

function UsageDayCard({ trend, locale }: { trend: DailyTrendData; locale: string }) {
  const { t } = useTranslation();
  const avg = trend.total / trend.days.length;
  const delta =
    trend.previousTotal !== null && trend.previousTotal > 0
      ? (trend.total - trend.previousTotal) / trend.previousTotal
      : null;

  return (
    <Card>
      <Text size="sm" className="text-muted-foreground">
        {t('stats.usage.dayAverage')}
      </Text>
      <View className="flex-row flex-wrap items-center gap-2">
        <Text size="3xl" bold className="text-foreground tabular-nums">
          {`${formatNumber(avg, locale, { maximumFractionDigits: 1 })} kWh`}
        </Text>
        {delta !== null ? (
          <Badge variant={delta > 0 ? 'warning' : 'success'}>
            <BadgeText>
              {t('stats.usage.vsPrevious', { pct: signedPercent(delta, locale) })}
            </BadgeText>
          </Badge>
        ) : null}
      </View>
      <LineChart
        series={trend.days.map((d) => d.value)}
        comparison={{ values: trend.rollingAverage, style: 'dashed' }}
        xLabels={[trend.days[0], trend.days[trend.days.length - 1]].map(({ date }) =>
          dayLabel(date, locale, { day: 'numeric', month: 'numeric' }),
        )}
        accessibilityLabel={t('stats.usage.dayChartSummary', {
          count: trend.days.length,
          avg: formatNumber(avg, locale, { maximumFractionDigits: 1 }),
        })}
      />
      <Text size="xs" className="text-muted-foreground">
        {t('stats.usage.rollingAverage')}
      </Text>
    </Card>
  );
}

function UsageWeekCard({
  pairs,
  weekly,
  locale,
}: {
  pairs: readonly PeriodPair[];
  weekly: boolean;
  locale: string;
}) {
  const { t } = useTranslation();
  const totalCurrent = pairs.reduce((sum, p) => sum + p.current, 0);
  const totalPrevious = pairs.reduce((sum, p) => sum + p.previous, 0);
  const average = totalCurrent / pairs.length;
  const delta = totalPrevious > 0 ? (totalCurrent - totalPrevious) / totalPrevious : null;

  return (
    <Card>
      <Text size="sm" className="text-muted-foreground">
        {t(weekly ? 'stats.usage.weekAverage' : 'stats.usage.dayAverage')}
      </Text>
      <View className="flex-row flex-wrap items-center gap-2">
        <Text size="3xl" bold className="text-foreground tabular-nums">
          {`${formatNumber(average, locale, { maximumFractionDigits: 1 })} kWh`}
        </Text>
        {delta !== null ? (
          <Badge variant={delta > 0 ? 'warning' : 'success'}>
            <BadgeText>
              {t('stats.usage.vsPrevious', { pct: signedPercent(delta, locale) })}
            </BadgeText>
          </Badge>
        ) : null}
      </View>
      <LineChart
        series={pairs.map((p) => p.current)}
        comparison={{ values: pairs.map((p) => p.previous), style: 'dashed' }}
        xLabels={pairs.map((p) =>
          weekly
            ? dayLabel(p.first, locale, { day: 'numeric', month: 'numeric' })
            : dayLabel(p.first, locale, { weekday: 'short' }),
        )}
        accessibilityLabel={t('stats.usage.weekChartSummary', { count: pairs.length })}
      />
      <Text size="xs" className="text-muted-foreground">
        {t('stats.usage.previousSeries')}
      </Text>
    </Card>
  );
}

function UsageCycleCard({ cycle, locale }: { cycle: CycleComparison; locale: string }) {
  const { t } = useTranslation();
  const totalNow = cycle.current[cycle.current.length - 1] ?? 0;
  const midIndex = Math.floor((cycle.dates.length - 1) / 2);
  const xLabels =
    cycle.dates.length >= 3
      ? [0, midIndex, cycle.dates.length - 1].map((i) =>
          dayLabel(cycle.dates[i], locale, { day: 'numeric', month: 'numeric' }),
        )
      : cycle.dates.map((d) => dayLabel(d, locale, { day: 'numeric', month: 'numeric' }));

  return (
    <Card>
      <Text size="sm" className="text-muted-foreground">
        {t('stats.usage.cycleTotal')}
      </Text>
      <View className="flex-row flex-wrap items-center gap-2">
        <Text size="3xl" bold className="text-foreground tabular-nums">
          {`${formatNumber(totalNow, locale, { maximumFractionDigits: 1 })} kWh`}
        </Text>
        {cycle.changeRatio !== null ? (
          <Badge variant={cycle.changeRatio > 0 ? 'warning' : 'success'}>
            <BadgeText>
              {t(cycle.changeRatio <= 0 ? 'stats.usage.cycleLess' : 'stats.usage.cycleMore', {
                pct: formatNumber(Math.abs(cycle.changeRatio), locale, {
                  style: 'percent',
                  maximumFractionDigits: 0,
                }),
              })}
            </BadgeText>
          </Badge>
        ) : null}
      </View>
      {cycle.changeRatio === null ? (
        <Text size="sm" className="text-muted-foreground">
          {t('stats.usage.cycleNew')}
        </Text>
      ) : null}
      <LineChart
        series={cycle.current}
        comparison={{ values: cycle.previous, style: 'dashed' }}
        formatY={(v) => `${formatNumber(v, locale, { maximumFractionDigits: 0 })} kWh`}
        xLabels={xLabels}
        highlightIndex={cycle.current.length - 1}
        accessibilityLabel={t('stats.usage.cycleChartSummary', {
          current: formatNumber(totalNow, locale, { maximumFractionDigits: 1 }),
        })}
      />
      <View className="flex-row flex-wrap items-center gap-4">
        <View className="flex-row items-center gap-2">
          <View className="bg-primary h-1 w-3 rounded-full" />
          <Text size="xs" className="text-muted-foreground">
            {t('stats.usage.thisCycle')}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <View className="bg-neutral h-1 w-3 rounded-full" />
          <Text size="xs" className="text-muted-foreground">
            {t('stats.usage.lastCycle')}
          </Text>
        </View>
      </View>
    </Card>
  );
}

/** One mode on its way: the chart card under its label, then the rows of the breakdown. */
function UsageSkeleton({ mode }: { mode: UsageMode }) {
  const { t } = useTranslation();
  const label = mode === 'cycle' ? 'stats.usage.cycleTotal' : 'stats.usage.dayAverage';

  return (
    <>
      <Card>
        <Text size="sm" className="text-muted-foreground">
          {t(label)}
        </Text>
        <Skeleton className="gap-3">
          <Bone className="h-[42px] w-32" />
          <View className="gap-2">
            <Bone className="h-40 rounded-2xl" />
            <Bone className="h-4" />
          </View>
          <Bone className="h-4 w-32" />
        </Skeleton>
      </Card>
      {mode !== 'cycle' ? (
        <View className="gap-2">
          {mode === 'day' ? (
            <Text size="sm" className="text-muted-foreground px-2 font-semibold">
              {t('stats.usage.recentDays')}
            </Text>
          ) : (
            <Skeleton className="px-2">
              <Bone className="h-5 w-32" />
            </Skeleton>
          )}
          <Skeleton>
            <ListGroup>
              {Array.from({ length: 7 }, (_, i) => (
                <View key={i} className="min-h-14 flex-row items-center gap-3 px-4 py-2">
                  <View className="flex-1 gap-1">
                    <Bone className="h-6 w-24" />
                    {mode === 'week' ? <Bone className="h-5 w-40" /> : null}
                  </View>
                  <Bone className="h-6 w-16" />
                </View>
              ))}
            </ListGroup>
          </Skeleton>
        </View>
      ) : null}
    </>
  );
}

export function StatsUsageScreen() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const [mode, setMode] = useState<UsageMode>('day');
  const [compare, setCompare] = useState<'week' | 'fourWeeks'>('week');

  const home = useQuery(homeQuery());
  const hasHome = Boolean(home.data);
  const daily = home.data?.detail === 'daily';
  const dailyStats = useQuery({ ...dailyStatsQuery(daily), enabled: hasHome });
  const bill = useQuery({ ...currentBillQuery(), enabled: hasHome });

  const { refreshing, onRefresh } = usePullRefresh(
    [() => dailyStats.refetch(), () => bill.refetch()],
    { onError: () => showSnackbar(t('stats.refreshFailed')) },
  );

  const renderBody = () => {
    if (home.data === null) return <EmptyState title={t('stats.noHome')} />;
    if (!home.data) {
      if (home.isError) {
        return <ErrorState error={home.error} onRetry={() => void home.refetch()} />;
      }
      if (home.fetchStatus === 'paused') return <OfflineState />;
    }

    if (!dailyStats.data) {
      if (dailyStats.isError) {
        return <ErrorState error={dailyStats.error} onRetry={() => void dailyStats.refetch()} />;
      }
      if (dailyStats.fetchStatus === 'paused') return <OfflineState />;
    }

    const renderMode = () => {
      if (!dailyStats.data) return <UsageSkeleton mode={mode} />;
      const { days, now } = dailyStats.data;
      const whole = days.slice(0, -1);

      if (mode === 'day') {
        const trend = buildDailyTrend(days);
        if (!trend || trend.days.length === 0) {
          return (
            <PreviewState
              title={t('stats.usage.emptyTitle')}
              description={t('stats.usage.emptyTrend')}
            >
              <UsageDayCard trend={SAMPLE_USAGE_TREND} locale={locale} />
            </PreviewState>
          );
        }
        const recent = [...trend.days].slice(-7).reverse();

        return (
          <>
            <UsageDayCard trend={trend} locale={locale} />

            <View className="gap-2">
              <Text size="sm" className="text-muted-foreground px-2 font-semibold">
                {t('stats.usage.recentDays')}
              </Text>
              <ListGroup>
                {recent.map((day) => (
                  <ListRow
                    key={day.date}
                    title={dayLabel(day.date, locale)}
                    value={`${formatNumber(day.value, locale, { maximumFractionDigits: 1 })} kWh`}
                  />
                ))}
              </ListGroup>
            </View>
          </>
        );
      }

      if (mode === 'week') {
        const fourWeeks = comparePeriods(whole, 7, 4);
        const weekly = compare === 'fourWeeks' && fourWeeks !== null;
        const pairs = weekly ? fourWeeks : comparePeriods(whole, 1, 7);
        if (!pairs) {
          return (
            <PreviewState
              title={t('stats.usage.emptyTitle')}
              description={t('stats.usage.emptyWeek')}
            >
              <UsageWeekCard pairs={SAMPLE_USAGE_WEEK} weekly={false} locale={locale} />
            </PreviewState>
          );
        }

        return (
          <>
            {fourWeeks ? (
              <SegmentedControl
                value={weekly ? 'fourWeeks' : 'week'}
                options={[
                  { value: 'week', label: t('stats.usage.last7Days') },
                  { value: 'fourWeeks', label: t('stats.usage.last4Weeks') },
                ]}
                onChange={setCompare}
              />
            ) : null}
            <UsageWeekCard pairs={pairs} weekly={weekly} locale={locale} />

            <View className="gap-2">
              <Text size="sm" className="text-muted-foreground px-2 font-semibold">
                {t(weekly ? 'stats.usage.weeklyBreakdown' : 'stats.usage.dailyBreakdown')}
              </Text>
              <ListGroup>
                {[...pairs].reverse().map((p) => {
                  const pairDelta = p.previous > 0 ? (p.current - p.previous) / p.previous : null;
                  const label = weekly
                    ? `${dayLabel(p.first, locale, { day: 'numeric', month: 'numeric' })} – ${dayLabel(p.last, locale, { day: 'numeric', month: 'numeric' })}`
                    : dayLabel(p.first, locale);
                  return (
                    <ListRow
                      key={p.first}
                      title={label}
                      subtitle={
                        pairDelta !== null
                          ? t('stats.usage.vsPrevious', { pct: signedPercent(pairDelta, locale) })
                          : undefined
                      }
                      value={`${formatNumber(p.current, locale, { maximumFractionDigits: 1 })} kWh`}
                    />
                  );
                })}
              </ListGroup>
            </View>
          </>
        );
      }

      if (bill.data === undefined) {
        if (bill.isError)
          return <ErrorState error={bill.error} onRetry={() => void bill.refetch()} />;
        if (bill.fetchStatus === 'paused') return <OfflineState />;
        return <UsageSkeleton mode="cycle" />;
      }

      const cycleStart =
        bill.data === null ? `${vnDayKey(now).slice(0, 8)}01` : bill.data.periodStart;
      const cycle = buildCycleComparison(days, cycleStart);
      if (!cycle) {
        return (
          <PreviewState title={t('stats.usage.emptyTitle')}>
            <UsageCycleCard cycle={SAMPLE_USAGE_CYCLE} locale={locale} />
          </PreviewState>
        );
      }

      return (
        <>
          {bill.isError ? <Banner tone="error">{errorMessage(bill.error, t)}</Banner> : null}
          <UsageCycleCard cycle={cycle} locale={locale} />
        </>
      );
    };

    return (
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerClassName="gap-6 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: Math.max(bottom, 24) }}
      >
        {dailyStats.isError ? (
          <Banner tone="error">{errorMessage(dailyStats.error, t)}</Banner>
        ) : null}

        <SegmentedControl
          value={mode}
          options={MODES.map((value) => ({ value, label: t(`stats.usage.modes.${value}`) }))}
          onChange={setMode}
        />

        {renderMode()}
      </ScrollView>
    );
  };

  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader
          title={t('stats.usage.title')}
          backLabel={t('stats.back')}
          onBack={() => router.back()}
        />
      </View>
      {renderBody()}
    </View>
  );
}
