import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { SCREEN } from '@/components/layout/spacing';
import { Banner } from '@/components/shared/banner';
import { DetailHeader } from '@/components/layout/detail-header';
import { ActionRow, InfoRow, ListGroup } from '@/components/shared/list-group';
import { HeaderButton } from '@/components/layout/header-button';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';
import { Button, ButtonText } from '@/components/ui/button';
import { Icon, InfoIcon } from '@/components/ui/icon';
import { buildForecastChart, cycleForecast, percentChange } from '@/features/billing/forecast';
import { useBillingCycleRefresh } from '@/features/billing/hooks/use-billing-day';
import { useVietnamDay } from '@/hooks/use-vietnam-day';
import {
  billForecastQuery,
  deviceForecastsQuery,
  pastBillsQuery,
  currentBillQuery,
} from '@/features/billing/queries';
import type { DeviceForecast } from '@/features/billing/device-forecast-schemas';
import { homeQuery } from '@/features/household/queries';
import { dailyStatsQuery } from '@/features/energy/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { errorMessage } from '@/lib/errors';
import { formatVnTime } from '@/lib/format';
import { showSnackbar } from '@/stores/snackbar-store';
import { DeviceForecastSheet } from '@/screens/money/components/device-forecast-sheet';
import {
  ForecastHeadlineCard,
  ForecastHeadlineSkeleton,
} from '@/screens/money/components/forecast-headline-card';
import {
  ForecastCumulativeCard,
  ForecastCumulativeContent,
  ForecastCumulativeSkeleton,
} from '@/screens/money/components/forecast-cumulative-card';
import { HowForecastSheet } from '@/screens/money/components/how-forecast-sheet';
import { useLocale } from '@/i18n/use-locale';

import { ForecastPreview } from './components/forecast-preview';
import {
  DeviceForecastsSection,
  DeviceForecastsSkeleton,
} from './components/device-forecasts-section';

/** The screen's sections while the bill or the forecast is on its way. */
function ForecastSkeleton() {
  const { t } = useTranslation();
  return (
    <View className={SCREEN}>
      <ForecastHeadlineSkeleton />
      <ForecastCumulativeCard>
        <ForecastCumulativeSkeleton />
      </ForecastCumulativeCard>
      <DeviceForecastsSkeleton />
      <ListGroup>
        <InfoRow icon={InfoIcon} title={t('money.howTitle')} trailing="chevron" />
      </ListGroup>
    </View>
  );
}

export function ForecastScreen() {
  const { t } = useTranslation();
  const locale = useLocale();
  const [howOpen, setHowOpen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<DeviceForecast | null>(null);

  const home = useQuery(homeQuery());
  const hasHome = Boolean(home.data);
  const daily = home.data?.detail === 'daily';
  const bill = useQuery(currentBillQuery());
  const today = useVietnamDay();
  useBillingCycleRefresh(today, bill.data?.periodEnd);
  const forecast = useQuery(billForecastQuery());
  const past = useQuery(pastBillsQuery());
  const deviceForecasts = useQuery(deviceForecastsQuery());
  const deviceForecastData =
    deviceForecasts.data?.status === 'available' &&
    deviceForecasts.data.data.periodEnd === bill.data?.periodEnd
      ? deviceForecasts.data.data
      : null;
  const dailyStats = useQuery({ ...dailyStatsQuery(home.data?.id ?? '', daily), enabled: hasHome });

  const { refreshing, onRefresh } = usePullRefresh(
    [
      () => bill.refetch(),
      () => forecast.refetch(),
      () => past.refetch(),
      () => deviceForecasts.refetch(),
      ...(hasHome ? [() => dailyStats.refetch()] : []),
    ],
    { onError: () => showSnackbar(t('errors.refreshFailed')) },
  );

  const retry = () => {
    if (home.isError) void home.refetch();
    if (bill.isError) void bill.refetch();
    if (forecast.isError) void forecast.refetch();
    if (past.isError) void past.refetch();
    if (deviceForecasts.isError) void deviceForecasts.refetch();
    if (hasHome && dailyStats.isError) void dailyStats.refetch();
  };

  const matchedForecast =
    bill.data && today <= bill.data.periodEnd ? cycleForecast(bill.data, forecast.data) : undefined;
  const canShowHow = Boolean(bill.data && matchedForecast);

  const renderBody = () => {
    if (bill.data === undefined || forecast.data === undefined) {
      const failure =
        bill.data === undefined && bill.isError
          ? bill.error
          : forecast.data === undefined && forecast.isError
            ? forecast.error
            : null;
      if (failure) return <ErrorState error={failure} onRetry={retry} />;
      if (bill.fetchStatus === 'paused' || forecast.fetchStatus === 'paused') {
        return <OfflineState />;
      }
      return <ForecastSkeleton />;
    }

    if (bill.data === null) {
      return (
        <EmptyState title={t('money.emptyTitle')} description={t('money.emptyDescription')}>
          <Button onPress={() => router.push('/settings/home')}>
            <ButtonText>{t('money.electricityInfo')}</ButtonText>
          </Button>
        </EmptyState>
      );
    }

    const running = bill.data;

    if (forecast.data === null) {
      return (
        <ScrollView
          contentContainerClassName={SCREEN}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <ForecastPreview />
        </ScrollView>
      );
    }

    if (!matchedForecast) {
      // A rollover refetch is in flight: wait for it rather than say there is no forecast.
      if (forecast.isFetching || bill.isFetching) return <ForecastSkeleton />;
      return (
        <ScrollView
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <EmptyState title={t('money.forecastCycleMismatch')} />
        </ScrollView>
      );
    }
    const f = matchedForecast;
    const lastBill = past.data?.[past.data.length - 1];
    const vsLast = lastBill ? percentChange(f.amount, lastBill.cost) : null;
    const chart = dailyStats.data
      ? buildForecastChart(running, f, dailyStats.data.days, lastBill, dailyStats.data.now)
      : null;

    const refreshError = bill.isError
      ? bill.error
      : forecast.isError
        ? forecast.error
        : past.isError && past.data !== undefined
          ? past.error
          : dailyStats.isError && dailyStats.data !== undefined
            ? dailyStats.error
            : null;
    const pausedWithCache =
      !refreshError &&
      (bill.fetchStatus === 'paused' || forecast.fetchStatus === 'paused') &&
      forecast.dataUpdatedAt > 0;

    return (
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerClassName={SCREEN}
      >
        {refreshError ? <Banner tone="error">{errorMessage(refreshError, t)}</Banner> : null}
        {pausedWithCache ? (
          <Banner tone="info">
            {t('money.offlineCached', { time: formatVnTime(forecast.dataUpdatedAt, locale) })}
          </Banner>
        ) : null}

        <ForecastHeadlineCard forecast={f} vsLast={vsLast} />

        {dailyStats.data && !chart ? null : (
          <ForecastCumulativeCard>
            {(home.isError && !home.data) ||
            (dailyStats.isError && dailyStats.data === undefined) ? (
              <ErrorState
                className="flex-none p-2"
                error={dailyStats.error ?? home.error}
                onRetry={retry}
              />
            ) : dailyStats.data === undefined ? (
              <ForecastCumulativeSkeleton />
            ) : chart ? (
              <ForecastCumulativeContent
                chart={chart}
                periodStart={running.periodStart}
                periodEnd={running.periodEnd}
                usedKwh={running.kwh}
                forecastKwh={f.kwh}
              />
            ) : null}
          </ForecastCumulativeCard>
        )}

        <DeviceForecastsSection
          query={deviceForecasts}
          devices={deviceForecastData?.devices}
          onSelect={setSelectedDevice}
        />

        <ListGroup>
          <ActionRow
            testID="forecast-how-row"
            icon={InfoIcon}
            title={t('money.howTitle')}
            onPress={() => setHowOpen(true)}
          />
        </ListGroup>
      </ScrollView>
    );
  };

  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader
          title={t('money.forecastTitle')}
          backLabel={t('money.back')}
          onBack={() => router.back()}
          trailing={
            canShowHow ? (
              <HeaderButton
                accessibilityLabel={t('money.howTitle')}
                onPress={() => setHowOpen(true)}
              >
                <Icon as={InfoIcon} size="lg" />
              </HeaderButton>
            ) : undefined
          }
        />
      </View>
      {renderBody()}
      {bill.data && forecast.data ? (
        <HowForecastSheet
          open={howOpen}
          onClose={() => setHowOpen(false)}
          bill={bill.data}
          forecast={forecast.data}
        />
      ) : null}
      {selectedDevice ? (
        <DeviceForecastSheet
          device={selectedDevice}
          periodEnd={deviceForecastData?.periodEnd ?? forecast.data?.periodEnd ?? ''}
          onClose={() => setSelectedDevice(null)}
        />
      ) : null}
    </View>
  );
}
