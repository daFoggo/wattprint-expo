import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  periodDelta,
  usageCycleStart,
  buildCycleComparison,
  buildDailyTrend,
  comparePeriods,
  dayLabel,
} from '@/features/energy/days';
import { Banner } from '@/components/shared/banner';
import { DetailScreen } from '@/components/layout/detail-screen';
import { InfoRow, ListGroup } from '@/components/shared/list-group';
import { SegmentedControl } from '@/components/shared/segmented-control';
import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';
import { PreviewState } from '@/components/states/preview-state';
import { Text } from '@/components/ui/text';
import { currentBillQuery } from '@/features/billing/queries';
import { homeQuery } from '@/features/household/queries';
import { awayPeriodsQuery, dailyStatsQuery } from '@/features/energy/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { errorMessage } from '@/lib/errors';
import { formatNumber, formatSignedPercent } from '@/lib/format';
import { showSnackbar } from '@/stores/snackbar-store';
import { useLocale } from '@/i18n/use-locale';

import { UsageDayCard } from './components/usage-day-card';
import { UsageComparisonCard } from './components/usage-comparison-card';
import { UsageCycleCard } from './components/usage-cycle-card';
import { UsageSkeleton } from './components/usage-skeleton';
import { homeGuard } from './components/home-guard';
import { sampleUsageCycle, sampleUsageTrend, sampleUsageWeek } from './preview-data';

type UsageMode = 'day' | 'week' | 'cycle';
const MODES: readonly UsageMode[] = ['day', 'week', 'cycle'];

export function StatsUsageScreen() {
  const { t } = useTranslation();
  const locale = useLocale();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const [mode, setMode] = useState<UsageMode>('day');
  const [compare, setCompare] = useState<'week' | 'fourWeeks'>('week');

  const home = useQuery(homeQuery());
  const hasHome = Boolean(home.data);
  const daily = home.data?.detail === 'daily';
  const dailyStats = useQuery({ ...dailyStatsQuery(home.data?.id ?? '', daily), enabled: hasHome });
  const away = useQuery({ ...awayPeriodsQuery(home.data?.id ?? '', daily), enabled: hasHome });
  const bill = useQuery({ ...currentBillQuery(), enabled: hasHome });

  const { refreshing, onRefresh } = usePullRefresh(
    [() => dailyStats.refetch(), () => bill.refetch(), () => away.refetch().then(() => undefined)],
    { onError: () => showSnackbar(t('stats.refreshFailed')) },
  );

  const renderBody = () => {
    const blocked = homeGuard(home, t('stats.noHome'));
    if (blocked) return blocked;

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
          const sample = sampleUsageTrend();
          return (
            <PreviewState
              title={t('stats.usage.emptyTitle')}
              description={t('stats.usage.emptyTrend')}
            >
              {sample ? <UsageDayCard trend={sample} locale={locale} /> : null}
            </PreviewState>
          );
        }
        const recent = [...trend.days].slice(-7).reverse();

        return (
          <>
            <UsageDayCard trend={trend} locale={locale} awayPeriods={away.data} />

            <View className="gap-2">
              <Text size="sm" className="text-muted-foreground px-2 font-semibold">
                {t('stats.usage.recentDays')}
              </Text>
              <ListGroup>
                {recent.map((day) => (
                  <InfoRow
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
          const sample = sampleUsageWeek();
          return (
            <PreviewState
              title={t('stats.usage.emptyTitle')}
              description={t('stats.usage.emptyWeek')}
            >
              {sample ? (
                <UsageComparisonCard pairs={sample} comparison="week" locale={locale} />
              ) : null}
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
            <UsageComparisonCard
              pairs={pairs}
              comparison={weekly ? 'fourWeeks' : 'week'}
              locale={locale}
              awayPeriods={away.data}
            />

            <View className="gap-2">
              <Text size="sm" className="text-muted-foreground px-2 font-semibold">
                {t(weekly ? 'stats.usage.weeklyBreakdown' : 'stats.usage.dailyBreakdown')}
              </Text>
              <ListGroup>
                {[...pairs].reverse().map((p) => {
                  const pairDelta = periodDelta(p.current, p.previous);
                  const label = weekly
                    ? `${dayLabel(p.first, locale, { day: 'numeric', month: 'numeric' })} – ${dayLabel(p.last, locale, { day: 'numeric', month: 'numeric' })}`
                    : dayLabel(p.first, locale);
                  return (
                    <InfoRow
                      key={p.first}
                      title={label}
                      subtitle={
                        pairDelta !== null
                          ? t('stats.usage.vsPrevious', {
                              pct: formatSignedPercent(pairDelta, locale),
                            })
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

      const cycleStart = usageCycleStart(now, bill.data);
      const cycle = buildCycleComparison(days, cycleStart);
      if (!cycle) {
        return (
          <PreviewState title={t('stats.usage.emptyTitle')}>
            <UsageCycleCard cycle={sampleUsageCycle()} locale={locale} />
          </PreviewState>
        );
      }

      return (
        <>
          {bill.isError ? <Banner tone="error">{errorMessage(bill.error, t)}</Banner> : null}
          <UsageCycleCard cycle={cycle} locale={locale} awayPeriods={away.data} />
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
    <DetailScreen
      title={t('stats.usage.title')}
      backLabel={t('stats.back')}
      onBack={() => router.back()}
    >
      {renderBody()}
    </DetailScreen>
  );
}
