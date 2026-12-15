import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import {
  latestBillCost,
  cycleDay,
  cycleForecast,
  percentChange,
} from '@/features/billing/forecast';
import { TAB_SCREEN } from '@/components/layout/spacing';
import { Banner } from '@/components/shared/banner';
import { EyebrowCard } from '@/components/shared/eyebrow-card';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';
import { PreviewState } from '@/components/states/preview-state';
import { Button, ButtonText } from '@/components/ui/button';
import { Divider } from '@/components/ui/divider';
import { Progress, ProgressFilledTrack } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { WappiAvatar } from '@/components/shared/wappi-avatar/wappi-avatar';
import { useBillingCycleRefresh } from '@/features/billing/hooks/use-billing-day';
import { useVietnamDay } from '@/hooks/use-vietnam-day';
import { billForecastQuery, pastBillsQuery, currentBillQuery } from '@/features/billing/queries';
import { homeQuery } from '@/features/household/queries';
import { planQuery } from '@/features/plan/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { errorMessage } from '@/lib/errors';
import { formatCurrency, formatNumber, formatVnDayLabel, formatVnTime } from '@/lib/format';
import { AppHeader } from '@/screens/layout/app-header';
import { showSnackbar } from '@/stores/snackbar-store';
import {
  ForecastOverview,
  ForecastOverviewSkeleton,
} from '@/screens/money/components/forecast-overview';
import { useLocale } from '@/i18n/use-locale';

import { PastBillsRow } from './components/past-bills-row';
import { TierBreakdownList } from './components/tier-breakdown-list';
import { BillTierCard } from './components/bill-tier-card';
import { BillSkeleton } from './components/bill-skeleton';
import { MoneyPlanRow } from './components/money-plan-row';
import { SAMPLE_FORECAST, SAMPLE_FORECAST_VS_LAST } from './preview-data';

function MoneyContent() {
  const { t } = useTranslation();
  const locale = useLocale();
  const tabBarInset = useTabBarInset();
  const today = useVietnamDay();

  const client = useQueryClient();
  const home = useQuery(homeQuery());
  const homeId = home.data?.id ?? '';
  const hasHome = Boolean(home.data);
  const bill = useQuery({ ...currentBillQuery(), enabled: hasHome });
  const forecast = useQuery({ ...billForecastQuery(), enabled: hasHome });
  useBillingCycleRefresh(today, bill.data?.periodEnd);
  const past = useQuery({ ...pastBillsQuery(), enabled: hasHome, select: latestBillCost });
  const planOptions = planQuery(homeId);
  const plan = useQuery({ ...planOptions, enabled: hasHome, notifyOnChangeProps: [] });
  const { refreshing, onRefresh } = usePullRefresh(
    [() => bill.refetch(), () => forecast.refetch(), () => past.refetch(), () => plan.refetch()],
    { onError: () => showSnackbar(t('errors.refreshFailed')) },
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
  }

  if (bill.data === undefined) {
    if (bill.isError) return <ErrorState error={bill.error} onRetry={retry} />;
    if (bill.fetchStatus === 'paused') return <OfflineState />;
  }

  if (bill.data === undefined) {
    return (
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerClassName={TAB_SCREEN}
      >
        <BillSkeleton />
        <PastBillsRow hasHome={hasHome} />
        <View style={{ height: tabBarInset }} />
      </ScrollView>
    );
  }

  if (bill.data === null) {
    return (
      <ScrollView
        contentContainerClassName="grow"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <EmptyState
          title={t('money.emptyTitle')}
          art={<WappiAvatar state="playful" size={96} />}
          description={t('money.emptyDescription')}
        >
          <Button onPress={() => router.push('/settings/home')}>
            <ButtonText>{t('money.electricityInfo')}</ButtonText>
          </Button>
        </EmptyState>
        <MoneyPlanRow mode="no-tariff" homeId={homeId} />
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
  const vnd = (amount: number) => formatCurrency(amount, locale, 'VND');
  const usedLabel = formatNumber(running.kwh, locale, { maximumFractionDigits: 1 });
  const forecastData =
    today <= running.periodEnd ? cycleForecast(running, forecast.data) : undefined;

  const forecastVsLast =
    forecastData && past.data != null ? percentChange(forecastData.amount, past.data) : null;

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
      contentContainerClassName={TAB_SCREEN}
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
        onPress={forecastData ? () => router.push('/money/forecast') : undefined}
      >
        <Text size="sm" className="text-muted-foreground tabular-nums">
          {t('money.cycleLine', {
            day: cycle.day,
            total: cycle.total,
            from: formatVnDayLabel(running.periodStart, locale),
            to: formatVnDayLabel(running.periodEnd, locale),
          })}
        </Text>
        <Text size="3xl" bold className="text-primary-strong tabular-nums">
          {formatCurrency(running.amountTotal, locale, 'VND')}
        </Text>
        <Progress
          value={(cycle.day / cycle.total) * 100}
          accessibilityLabel={t('money.cycleProgress', { day: cycle.day, total: cycle.total })}
        >
          <ProgressFilledTrack />
        </Progress>
        <Text size="sm" className="text-muted-foreground tabular-nums">
          {t('money.usedToday', { kwh: usedLabel, money: vnd(running.todayAmount) })}
        </Text>
        <Divider />
        {forecastData === undefined && forecast.isError ? (
          <ErrorState
            className="flex-none p-2"
            error={forecast.error}
            onRetry={() => {
              void forecast.refetch();
              if (client.getQueryState(planOptions.queryKey)?.status === 'error')
                void plan.refetch();
            }}
          />
        ) : forecastData === undefined ? (
          forecast.fetchStatus === 'paused' ? (
            <OfflineState className="flex-none p-2" />
          ) : forecast.isFetching || forecast.isPending ? (
            <ForecastOverviewSkeleton />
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
        <MoneyPlanRow
          mode="cycle"
          homeId={homeId}
          running={running}
          forecastData={forecastData}
          forecastFailed={forecastData === undefined && forecast.isError}
        />
      </EyebrowCard>

      <BillTierCard running={running} forecastData={forecastData} />
      <TierBreakdownList running={running} />

      <PastBillsRow hasHome={hasHome} />

      <View style={{ height: tabBarInset }} />
    </ScrollView>
  );
}

export function MoneyScreen() {
  const { t } = useTranslation();
  return (
    <View className="bg-background flex-1">
      <AppHeader title={t('tabs.money')} />
      <MoneyContent />
    </View>
  );
}
