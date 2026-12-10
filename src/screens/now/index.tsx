import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Trans, useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { Banner } from '@/components/banner';
import { Headline, HeadlineEm } from '@/components/headline';
import { ListGroup, ListRow } from '@/components/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Text } from '@/components/ui/text';
import { AlertFeedback } from '@/features/alerts/components/alert-feedback';
import { alertCopy, isModelAlert } from '@/features/alerts/presentation';
import { recentAlertsQuery } from '@/features/alerts/queries';
import { runningBillQuery } from '@/features/billing/queries';
import { devicesQuery } from '@/features/devices/queries';
import {
  activityQuery,
  overviewQuery,
  usualDeltaQuery,
  yesterdayQuery,
} from '@/features/energy/queries';
import { homeQuery } from '@/features/household/queries';
import { saving } from '@/features/plan/math';
import { weatherQuery } from '@/features/weather/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { ApiError, errorCode, errorMessage } from '@/lib/errors';
import { formatCurrency, formatNumber, vnDayKey } from '@/lib/format';
import { AppHeader } from '@/screens/app-header';
import { showSnackbar } from '@/stores/snackbar-store';
import { useTabBarStore } from '@/stores/tab-bar-store';

import { ActivityList } from './activity-list';
import { LivePowerCard } from './live-power-card';
import { WeatherChip } from './weather-chip';

function NowContent() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const home = useQuery(homeQuery());
  const tabBarInset = useTabBarInset();
  const reportScroll = useTabBarStore((s) => s.scrolled);
  const id = home.data?.id ?? '';
  const enabled = Boolean(id);
  const daily = home.data?.detail === 'daily';
  const bill = useQuery({ ...runningBillQuery(), enabled });
  const devices = useQuery({ ...devicesQuery(), enabled });
  const overview = useQuery({ ...overviewQuery(id), enabled: enabled && !daily });
  const usual = useQuery({ ...usualDeltaQuery(id), enabled: enabled && !daily });
  const yesterday = useQuery({ ...yesterdayQuery(id), enabled: enabled && daily });
  const activity = useQuery({ ...activityQuery(id), enabled: enabled && !daily });
  const alerts = useQuery({ ...recentAlertsQuery(id, daily), enabled });
  const weather = useQuery({ ...weatherQuery(id, locale.startsWith('vi') ? 'vi' : 'en'), enabled });
  const core = [home, bill, devices, daily ? yesterday : overview];
  const queries = [...core, alerts, ...(daily ? [] : [activity, usual])];
  const reported = queries.filter((query) => query !== usual);
  const usualUnavailable = usual.error instanceof ApiError && usual.error.status >= 500;
  const refresh = usePullRefresh(
    enabled
      ? [
          ...reported.map((query) => query.refetch),
          // Weather and the usual-usage model are extras: their failure is not a failed refresh.
          async () => {
            await Promise.all([weather.refetch(), ...(daily ? [] : [usual.refetch()])]);
          },
        ]
      : [home.refetch],
    { onError: () => showSnackbar(t('money.refreshFailed')) },
  );
  const rawError = queries.find(
    (query) => query.isError && !(query === usual && usualUnavailable),
  )?.error;
  const loadingHome = queries.some(
    (query) =>
      query !== usual &&
      ['energy_unavailable', 'energy_timeout'].includes(errorCode(query.error) ?? ''),
  );
  const blocking = core.find((query) => query.data === undefined && query.isError);
  const dayData = daily ? yesterday.data : overview.data?.todayKwh;
  const usage = dayData ?? (daily ? null : bill.data?.todayKwh || null);
  const hasUsableData =
    usage !== null || (devices.data?.some((device) => device.todayKwh > 0) ?? false);
  const canShowMeasurements = hasUsableData || (!daily && overview.data?.watts != null);
  const reportedUsage = usage ?? 0;

  if (home.data === null) return <EmptyState title={t('comingSoon.title')} />;
  if (blocking && !canShowMeasurements && !loadingHome) {
    return <ErrorState error={blocking.error} onRetry={refresh.onRefresh} />;
  }
  if (
    !loadingHome &&
    !canShowMeasurements &&
    core.some((query) => query.data === undefined && query.fetchStatus === 'paused')
  ) {
    return <OfflineState />;
  }
  if (!loadingHome && !canShowMeasurements && core.some((query) => query.isPending)) {
    return <LoadingState />;
  }

  const runningBill = bill.data;
  const yesterdayDate = vnDayKey(yesterday.dataUpdatedAt - 86_400_000);
  const cost =
    runningBill && usage !== null
      ? daily
        ? yesterdayDate >= runningBill.periodStart
          ? saving(
              runningBill.kwh - runningBill.todayKwh,
              reportedUsage,
              runningBill.tiers.map((tier) => ({
                from_kwh: tier.fromKwh,
                to_kwh: tier.toKwh,
                price_per_kwh: tier.price,
              })),
              runningBill.vatRate,
            )
          : null
        : runningBill.todayAmount
      : null;
  const withCost = cost !== null;
  const titleKey = daily
    ? withCost
      ? 'now.yesterdayMoney'
      : 'now.yesterdayEnergy'
    : withCost
      ? 'now.todayMoney'
      : 'now.todayEnergy';
  const delta = daily || usualUnavailable ? null : (usual.data ?? null);
  const watts = daily ? null : (overview.data?.watts ?? null);
  const latest = alerts.data?.recent[0];
  const latestCopy = latest ? alertCopy(latest, t, locale, daily) : null;
  const canWrite = home.data?.role !== 'viewer';
  const readingsReady = usage !== null;

  return (
    <ScrollView
      scrollEventThrottle={16}
      onScroll={(event) => reportScroll(event.nativeEvent.contentOffset.y)}
      refreshControl={<RefreshControl {...refresh} />}
    >
      <View className="gap-3 px-4 py-3">
        {loadingHome ? (
          <Banner tone="info">{t('now.loadingHome')}</Banner>
        ) : rawError ? (
          <Banner tone="error">{errorMessage(rawError, t)}</Banner>
        ) : null}
        {readingsReady || watts !== null ? (
          <View className="bg-card gap-3 rounded-3xl p-4">
            {readingsReady ? (
              <Headline>
                <Trans
                  i18nKey={titleKey}
                  components={{ em: <HeadlineEm /> }}
                  values={{
                    money: withCost ? formatCurrency(cost, locale, 'VND') : '',
                    kwh: t('plan.kwh', {
                      kwh: formatNumber(reportedUsage, locale, { maximumFractionDigits: 1 }),
                    }),
                  }}
                />
              </Headline>
            ) : null}
            <View className="flex-row flex-wrap items-center gap-2">
              {delta !== null ? (
                <Badge variant={delta > 0 ? 'warning' : 'success'}>
                  <BadgeText>
                    {t('now.usual', {
                      value: formatNumber(delta, locale, {
                        style: 'percent',
                        signDisplay: 'exceptZero',
                      }),
                    })}
                  </BadgeText>
                </Badge>
              ) : null}
              {watts !== null ? (
                <Badge variant="secondary">
                  <BadgeText>
                    {t('now.watts', {
                      value: formatNumber(watts, locale, { maximumFractionDigits: 0 }),
                    })}
                  </BadgeText>
                </Badge>
              ) : null}
              {daily ? (
                <Text size="sm" className="text-muted-foreground">
                  {t('now.daily')}
                </Text>
              ) : null}
              {weather.data && !weather.isError ? <WeatherChip weather={weather.data} /> : null}
            </View>
          </View>
        ) : !loadingHome ? (
          <EmptyState
            className="flex-none"
            title={t(daily ? 'now.noDailyReadings' : 'now.noReadings')}
          >
            {weather.data && !weather.isError ? <WeatherChip weather={weather.data} /> : null}
          </EmptyState>
        ) : null}
        {latestCopy && latest ? (
          <Banner tone={latest.severity === 'info' ? 'info' : 'warning'}>
            <Text bold>{latestCopy.title}</Text>
            <Text size="sm" className="text-muted-foreground">
              {latestCopy.body}
            </Text>
            {canWrite && isModelAlert(latest) ? (
              <AlertFeedback key={latest.id} alert={latest} homeId={id} canWrite />
            ) : null}
          </Banner>
        ) : null}
        {devices.data && (readingsReady || devices.data.length > 0) ? (
          <LivePowerCard devices={devices.data} daily={daily} />
        ) : null}
        <ListGroup>
          <ListRow
            title={t('alerts.title')}
            value={alerts.data ? t('now.needsReview', { count: alerts.data.count }) : undefined}
            onPress={() => router.push('/alerts')}
          />
        </ListGroup>
        {!daily && activity.data ? <ActivityList key={id} activity={activity.data} /> : null}
      </View>
      <View style={{ height: tabBarInset }} />
    </ScrollView>
  );
}

export function Now() {
  return (
    <View className="bg-background flex-1">
      <AppHeader />
      <NowContent />
    </View>
  );
}
