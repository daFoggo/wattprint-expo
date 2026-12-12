import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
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
import { PreviewState } from '@/components/states/preview-state';
import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Divider } from '@/components/ui/divider';
import { CalendarDaysIcon } from '@/components/ui/icon';
import { Progress, ProgressFilledTrack } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { TierLadder } from '@/features/billing/components/tier-ladder';
import {
  cycleDay,
  cycleForecast,
  dailyAverageCost,
  percentChange,
  remainingToNextTier,
} from '@/features/billing/forecast';
import { useBillingCycleRefresh, useVietnamDay } from '@/features/billing/hooks/use-billing-day';
import { billForecastQuery, pastBillsQuery, runningBillQuery } from '@/features/billing/queries';
import { homeQuery } from '@/features/household/queries';
import { planProgress } from '@/features/plan/presentation';
import { planQuery } from '@/features/plan/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { errorMessage } from '@/lib/errors';
import { formatCurrency, formatMoneyShort, formatNumber, formatVnDayLabel } from '@/lib/format';
import { planTariff } from '@/lib/pricing';
import { AppHeader } from '@/screens/app-header';
import { showSnackbar } from '@/stores/snackbar-store';

import { ForecastOverview } from './forecast-summary';
import { formatCycleMonth, formatSignedPercent, formatVnTime } from './format-helpers';
import { SAMPLE_FORECAST, SAMPLE_FORECAST_VS_LAST } from './sample';

// Same order as the colours in TierLadder, so a tier keeps its colour in the chart and in the bill.
const TIER_DOTS = ['bg-primary', 'bg-grid', 'bg-warning', 'bg-neutral', 'bg-destructive'];

function MoneyContent() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const tabBarInset = useTabBarInset();
  const today = useVietnamDay();

  const home = useQuery(homeQuery());
  const hasHome = Boolean(home.data);
  const bill = useQuery({ ...runningBillQuery(), enabled: hasHome });
  const forecast = useQuery({ ...billForecastQuery(), enabled: hasHome });
  useBillingCycleRefresh(today, bill.data?.periodEnd);
  const past = useQuery({ ...pastBillsQuery(), enabled: hasHome });
  const plan = useQuery({ ...planQuery(home.data?.id ?? ''), enabled: hasHome });
  const progress = plan.data
    ? planProgress(plan.data.days, plan.data.actions, planTariff(bill.data, plan.data.forecastKwh))
    : null;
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
  const cycle = cycleDay(
    running.periodStart,
    running.periodEnd,
    Date.parse(today + 'T00:00:00+07:00'),
  );
  const snapshotDay = cycleDay(running.periodStart, running.periodEnd, bill.dataUpdatedAt).day;
  const dailyAvg = dailyAverageCost(running, snapshotDay);
  const remaining = remainingToNextTier(running);
  const topTier = running.tiers[running.tiers.length - 1];
  const vnd = (amount: number) => formatCurrency(amount, locale, 'VND');
  const kwh = (value: number) => formatNumber(value, locale, { maximumFractionDigits: 1 });
  const usedLabel = formatNumber(running.kwh, locale, { maximumFractionDigits: 1 });
  const forecastData =
    today <= running.periodEnd ? cycleForecast(running, forecast.data) : undefined;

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

      <EyebrowCard
        eyebrow={t('money.thisCycleEyebrow')}
        href={forecastData ? '/money/forecast' : undefined}
      >
        <Text size="sm" className="text-muted-foreground tabular-nums">
          {t('money.cycleProgress', { day: cycle.day, total: cycle.total })}
        </Text>
        <Text size="sm" className="text-muted-foreground tabular-nums">
          {t('money.cycleDates', {
            from: formatVnDayLabel(running.periodStart, locale),
            to: formatVnDayLabel(running.periodEnd, locale),
          })}
        </Text>
        <Text size="3xl" bold className="text-foreground tabular-nums">
          {formatCurrency(running.amountTotal, locale, 'VND')}
        </Text>
        <Progress
          value={(cycle.day / cycle.total) * 100}
          accessibilityLabel={t('money.cycleProgress', { day: cycle.day, total: cycle.total })}
        >
          <ProgressFilledTrack />
        </Progress>
        <Text size="sm" className="text-muted-foreground tabular-nums">
          {t('money.usedAndDaily', {
            kwh: usedLabel,
            daily: formatCurrency(Math.round(dailyAvg), locale, 'VND'),
          })}
        </Text>
        <Text size="sm" className="text-muted-foreground tabular-nums">
          {t('money.todayBill', { kwh: kwh(running.todayKwh), money: vnd(running.todayAmount) })}
        </Text>
        <Divider />
        {forecastData === undefined && forecast.isError ? (
          <ErrorState
            className="flex-none p-2"
            error={forecast.error}
            onRetry={() => void forecast.refetch()}
          />
        ) : forecastData === undefined ? (
          forecast.fetchStatus === 'paused' ? (
            <OfflineState className="flex-none p-2" />
          ) : forecast.isFetching || forecast.isPending ? (
            <LoadingState className="flex-none p-2" />
          ) : (
            <EmptyState className="flex-none p-2" title={t('money.forecastCycleMismatch')} />
          )
        ) : forecastData === null ? (
          <PreviewState title={t('money.needSevenDays')}>
            <ForecastOverview forecast={SAMPLE_FORECAST} vsLast={SAMPLE_FORECAST_VS_LAST} />
          </PreviewState>
        ) : (
          <ForecastOverview forecast={forecastData} vsLast={forecastVsLast} />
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
          usedTier={running.tier}
          forecastTier={forecastData?.tier}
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

      <Card>
        <Text bold>{t('money.how.vatTitle')}</Text>
        {running.tariffStraddle ? (
          <Text size="sm" className="text-muted-foreground">
            {t('money.currentTariffTiers')}
          </Text>
        ) : null}
        <ListGroup>
          {running.tiers.map((tier) => (
            <ListRow
              key={tier.index}
              testID={`tier-row-${tier.index}`}
              className={tier.kwh > 0 ? undefined : 'opacity-50'}
              leading={
                <View
                  className={`size-3 shrink-0 rounded-full ${TIER_DOTS[(tier.index - 1) % TIER_DOTS.length]}`}
                />
              }
              title={t('money.tierDetail', {
                tier: tier.index,
                range:
                  tier.toKwh === null
                    ? t('money.tierAbove', { from: kwh(tier.fromKwh) })
                    : t('money.tierBetween', { from: kwh(tier.fromKwh), to: kwh(tier.toKwh) }),
              })}
              subtitle={t('money.tierUse', { kwh: kwh(tier.kwh), rate: vnd(tier.price) })}
              value={vnd(tier.amount)}
            />
          ))}
          <ListRow title={t('money.how.subtotal')} value={vnd(running.amountBeforeVat)} />
          <ListRow
            title={
              running.tariffStraddle
                ? t('money.how.vatMixed')
                : t('money.how.vat', {
                    pct: formatNumber(Math.round(running.vatRate * 100), locale),
                  })
            }
            value={vnd(running.vatAmount)}
          />
          <ListRow title={t('money.how.total')} value={vnd(running.amountTotal)} />
        </ListGroup>
      </Card>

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
