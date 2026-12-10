import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { Banner } from '@/components/banner';
import { EyebrowCard } from '@/components/eyebrow-card';
import { Headline, HeadlineEm } from '@/components/headline';
import { ListGroup, ListRow } from '@/components/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CalendarDaysIcon } from '@/components/ui/icon';
import { Progress, ProgressFilledTrack } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { TierLadder } from '@/features/billing/components/tier-ladder';
import {
  cycleDay,
  dailyAverageCost,
  percentChange,
  remainingToNextTier,
} from '@/features/billing/forecast';
import { billForecastQuery, pastBillsQuery, runningBillQuery } from '@/features/billing/queries';
import { homeQuery } from '@/features/household/queries';
import { planProgress } from '@/features/plan/presentation';
import { planQuery } from '@/features/plan/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { errorMessage } from '@/lib/errors';
import { formatCurrency, formatMoneyShort, formatNumber } from '@/lib/format';
import { AppHeader } from '@/screens/app-header';
import { showSnackbar } from '@/stores/snackbar-store';
import { useTabBarStore } from '@/stores/tab-bar-store';

import { formatCycleMonth, formatSignedPercent, formatVnTime } from './format-helpers';

function MoneyContent() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const tabBarInset = useTabBarInset();
  const reportScroll = useTabBarStore((s) => s.scrolled);
  const [mountedAt] = useState(() => Date.now());

  const home = useQuery(homeQuery());
  const hasHome = Boolean(home.data);
  const bill = useQuery({ ...runningBillQuery(), enabled: hasHome });
  const forecast = useQuery({ ...billForecastQuery(), enabled: hasHome });
  const past = useQuery({ ...pastBillsQuery(), enabled: hasHome });
  const plan = useQuery({ ...planQuery(home.data?.id ?? ''), enabled: hasHome });
  const progress = plan.data ? planProgress(plan.data.days, plan.data.actions) : null;
  const activePlan = progress ? (
    <ListRow
      title={t('plan.running')}
      onPress={() => router.push('/plan')}
      value={
        <Progress className="w-20" value={progress.percent} accessibilityLabel={t('plan.progress')}>
          <ProgressFilledTrack />
        </Progress>
      }
    />
  ) : null;

  const { refreshing, onRefresh } = usePullRefresh(
    [() => bill.refetch(), () => forecast.refetch(), () => past.refetch(), () => plan.refetch()],
    { onError: () => showSnackbar(t('money.refreshFailed')) },
  );

  const retry = () => {
    if (home.isError) void home.refetch();
    if (bill.isError) void bill.refetch();
    if (forecast.isError) void forecast.refetch();
    if (past.isError) void past.refetch();
  };

  if (!home.data) {
    if (home.isError) return <ErrorState error={home.error} onRetry={retry} />;
    if (home.fetchStatus === 'paused') return <OfflineState />;
    return <LoadingState />;
  }

  if (bill.data === undefined) {
    if (bill.isError) return <ErrorState error={bill.error} onRetry={retry} />;
    if (bill.fetchStatus === 'paused') return <OfflineState />;
    return <LoadingState />;
  }

  if (bill.data === null) {
    return (
      <ScrollView
        contentContainerClassName="grow"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <EmptyState title={t('money.emptyTitle')} description={t('money.emptyDescription')}>
          <Button onPress={() => router.push('/settings/home')}>
            <ButtonText>{t('money.electricityInfo')}</ButtonText>
          </Button>
        </EmptyState>
        {activePlan ? <ListGroup className="mx-4">{activePlan}</ListGroup> : null}
        <View style={{ height: tabBarInset }} />
      </ScrollView>
    );
  }

  const running = bill.data;
  const now = bill.dataUpdatedAt > 0 ? bill.dataUpdatedAt : mountedAt;
  const cycle = cycleDay(running.periodStart, running.periodEnd, now);
  const dailyAvg = dailyAverageCost(running, cycle.day);
  const remaining = remainingToNextTier(running);
  const topTier = running.tiers[running.tiers.length - 1];
  const usedLabel = formatNumber(running.kwh, locale, { maximumFractionDigits: 1 });
  const forecastData = forecast.data;

  const pastList = past.data ?? [];
  const latestPast = pastList[pastList.length - 1];
  const previousPast = pastList[pastList.length - 2];
  const latestPastChange =
    latestPast && previousPast ? percentChange(latestPast.cost, previousPast.cost) : null;
  const forecastVsLast =
    forecastData && latestPast ? percentChange(forecastData.amount, latestPast.cost) : null;

  const refreshError = bill.isError
    ? bill.error
    : forecast.isError && forecast.data !== undefined
      ? forecast.error
      : past.isError && past.data !== undefined
        ? past.error
        : null;
  const pausedWithCache =
    !refreshError &&
    (bill.fetchStatus === 'paused' ||
      forecast.fetchStatus === 'paused' ||
      past.fetchStatus === 'paused') &&
    bill.dataUpdatedAt > 0;

  const warningMessage =
    running.status === 'partial' && running.tariffStraddle
      ? t('money.partialStraddleWarning')
      : running.status === 'partial'
        ? t('money.partialWarning')
        : running.tariffStraddle
          ? t('money.straddleWarning')
          : null;

  return (
    <ScrollView
      scrollEventThrottle={16}
      onScroll={(event) => reportScroll(event.nativeEvent.contentOffset.y)}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      contentContainerClassName="gap-3 px-4 pt-2 pb-4"
    >
      {refreshError ? <Banner tone="error">{errorMessage(refreshError, t)}</Banner> : null}
      {pausedWithCache ? (
        <Banner tone="info">
          {t('money.offlineCached', { time: formatVnTime(bill.dataUpdatedAt, locale) })}
        </Banner>
      ) : null}
      {warningMessage ? <Banner tone="warning">{warningMessage}</Banner> : null}

      <Card>
        <Text size="sm" className="text-muted-foreground tabular-nums">
          {t('money.cycleProgress', { day: cycle.day, total: cycle.total })}
        </Text>
        <Text size="3xl" bold className="text-foreground tabular-nums">
          {formatCurrency(running.amountTotal, locale, 'VND')}
        </Text>
        <Text size="sm" className="text-muted-foreground tabular-nums">
          {t('money.usedAndDaily', {
            kwh: usedLabel,
            daily: formatCurrency(Math.round(dailyAvg), locale, 'VND'),
          })}
        </Text>
      </Card>

      <EyebrowCard eyebrow={t('money.tiersEyebrow')}>
        <Headline>
          <Trans
            i18nKey="money.currentTier"
            values={{ tier: running.tier }}
            components={{ em: <HeadlineEm /> }}
          />
        </Headline>
        <TierLadder
          tiers={running.tiers}
          usedKwh={running.kwh}
          forecastKwh={forecastData ? forecastData.kwh : running.kwh}
          todayLabel={t('money.today')}
          endLabel={t('money.periodEnd')}
          accessibilityLabel={
            forecastData
              ? t('money.tierChart', {
                  tier: running.tier,
                  used: usedLabel,
                  forecast: formatNumber(forecastData.kwh, locale, { maximumFractionDigits: 1 }),
                })
              : t('money.tierChartNoForecast', { tier: running.tier, used: usedLabel })
          }
        />
        <Text size="sm" className="text-muted-foreground tabular-nums">
          {remaining
            ? t('money.remainingToTier', {
                kwh: formatNumber(Math.round(remaining.kwhLeft), locale),
                tier: remaining.nextTier,
                price: formatCurrency(remaining.nextPrice, locale, 'VND'),
              })
            : t('money.topTierSummary', {
                price: formatCurrency(topTier.price, locale, 'VND'),
              })}
        </Text>
      </EyebrowCard>

      <EyebrowCard
        eyebrow={t('money.forecastEyebrow')}
        href={forecastData ? '/money/forecast' : undefined}
      >
        {forecastData === undefined && forecast.isError ? (
          <ErrorState
            className="flex-none p-2"
            error={forecast.error}
            onRetry={() => void forecast.refetch()}
          />
        ) : forecastData === undefined ? (
          <LoadingState className="flex-none p-2" />
        ) : forecastData === null ? (
          <Text size="sm" className="text-muted-foreground">
            {t('money.needSevenDays')}
          </Text>
        ) : (
          <View className="gap-2">
            <Headline>
              {forecastData.next ? (
                <Trans
                  i18nKey="money.forecastHeadlineNext"
                  values={{
                    money: formatMoneyShort(forecastData.amount, locale),
                    tier: forecastData.next.tier,
                  }}
                  components={{ em: <HeadlineEm /> }}
                />
              ) : (
                <Trans
                  i18nKey="money.forecastHeadline"
                  values={{ money: formatMoneyShort(forecastData.amount, locale) }}
                  components={{ em: <HeadlineEm /> }}
                />
              )}
            </Headline>
            {forecastData.method === 'context' &&
            forecastData.amountP90 > forecastData.amountP10 ? (
              <Text size="sm" className="text-muted-foreground tabular-nums">
                {t('money.rangeShort', {
                  low: formatMoneyShort(forecastData.amountP10, locale),
                  high: formatMoneyShort(forecastData.amountP90, locale),
                })}
              </Text>
            ) : null}
            <View className="flex-row flex-wrap items-center gap-2">
              {forecastVsLast !== null ? (
                Math.abs(forecastVsLast) < 0.005 ? (
                  <Badge variant="secondary">
                    <BadgeText>{t('money.sameAsLast')}</BadgeText>
                  </Badge>
                ) : (
                  <Badge variant={forecastVsLast > 0 ? 'warning' : 'success'}>
                    <BadgeText>
                      {t('money.vsLastPct', { pct: formatSignedPercent(forecastVsLast, locale) })}
                    </BadgeText>
                  </Badge>
                )
              ) : null}
              {forecastData.simulated.length > 0 ? (
                <Badge variant="warning">
                  <BadgeText>{t('money.simulated')}</BadgeText>
                </Badge>
              ) : null}
            </View>
          </View>
        )}
        {activePlan ??
          (forecastData && plan.data === null ? (
            <Button onPress={() => router.push('/plan/new')}>
              <ButtonText>
                {forecastData.next
                  ? t('plan.createAvoidTier', { tier: forecastData.next.tier })
                  : t('plan.createSavings')}
              </ButtonText>
            </Button>
          ) : plan.isError ? (
            <ErrorState
              className="flex-none p-2"
              error={plan.error}
              onRetry={() => void plan.refetch()}
            />
          ) : null)}
      </EyebrowCard>

      {past.data === undefined && past.isError ? (
        <Card>
          <ErrorState
            className="flex-none p-2"
            title={t('money.pastBillsTitle')}
            error={past.error}
            onRetry={() => void past.refetch()}
          />
        </Card>
      ) : past.data !== undefined ? (
        <ListGroup>
          {latestPast ? (
            <ListRow
              testID="money-past-bills-row"
              icon={CalendarDaysIcon}
              title={t('money.billMonth', { month: formatCycleMonth(latestPast.periodStart) })}
              subtitle={t('money.kwhValue', {
                kwh: formatNumber(Math.round(latestPast.kwh), locale),
              })}
              value={
                <View className="items-end">
                  <Text size="md" className="text-foreground font-semibold tabular-nums">
                    {formatMoneyShort(latestPast.cost, locale)}
                  </Text>
                  {latestPastChange !== null ? (
                    <Text
                      size="xs"
                      className={`font-semibold tabular-nums ${
                        latestPastChange > 0 ? 'text-warning' : 'text-primary-strong'
                      }`}
                    >
                      {formatSignedPercent(latestPastChange, locale)}
                    </Text>
                  ) : null}
                </View>
              }
              onPress={() => router.push('/money/bills')}
            />
          ) : (
            <ListRow
              testID="money-past-bills-row"
              icon={CalendarDaysIcon}
              title={t('money.pastBillsTitle')}
              subtitle={t('money.noPastBills')}
              onPress={() => router.push('/money/bills')}
            />
          )}
        </ListGroup>
      ) : null}

      <View style={{ height: tabBarInset }} />
    </ScrollView>
  );
}

export function Money() {
  const { t } = useTranslation();
  return (
    <View className="bg-background flex-1">
      <AppHeader title={t('tabs.money')} />
      <MoneyContent />
    </View>
  );
}
