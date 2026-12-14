import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { Headline, HeadlineEm } from '@/components/shared/headline';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { alertCopy } from '@/features/alerts/presentation';
import { recentAlertsQuery } from '@/features/alerts/queries';
import { useVietnamDay } from '@/features/billing/hooks/use-billing-day';
import { billingKeys, billForecastQuery, runningBillQuery } from '@/features/billing/queries';
import { devicesKeys, devicesQuery } from '@/features/devices/queries';
import { activityQuery, overviewQuery, todayUsualQuery } from '@/features/energy/queries';
import { usualDelta } from '@/features/energy/usual';
import { isHomeStillLoading } from '@/features/household/home-loading';
import { homeQuery } from '@/features/household/queries';
import { planQuery } from '@/features/plan/queries';
import { weatherQuery } from '@/features/weather/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { errorMessage } from '@/lib/errors';
import { formatCurrency, formatNumber, vnDayKey } from '@/lib/format';
import { cyclePrice } from '@/lib/pricing';
import { AppHeader } from '@/shell/app-header';
import { showSnackbar } from '@/stores/snackbar-store';

import { ActivityList } from '@/screens/now/components/activity-list';
import { DeviceMix, DeviceMixSkeleton } from '@/screens/now/components/device-mix';
import { PlanCard } from '@/screens/now/components/plan-card';
import { usePrefetchTabs } from './use-prefetch-tabs';
import { WeatherPill } from '@/screens/now/components/weather-pill';

/** The headline and its badge: two lines of large type over one pill. */
function HeadlineSkeleton() {
  return (
    <Skeleton className="gap-2">
      <Bone className="h-[50px] w-full" />
      <Bone className="h-[34px] w-1/2" />
      <Bone className="h-6 w-32" />
    </Skeleton>
  );
}

function NowContent() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const home = useQuery(homeQuery());
  const tabBarInset = useTabBarInset();
  const id = home.data?.id ?? '';
  const enabled = Boolean(id);
  const daily = home.data?.detail === 'daily';
  const day = useVietnamDay();
  const queryClient = useQueryClient();
  const { refetch: refetchHome } = home;
  useFocusEffect(
    useCallback(() => {
      void refetchHome({ cancelRefetch: false });
    }, [refetchHome]),
  );

  const lastDay = useRef(day);
  useEffect(() => {
    if (lastDay.current === day) return;
    lastDay.current = day;
    void queryClient.invalidateQueries({ queryKey: billingKeys.current });
    void queryClient.invalidateQueries({ queryKey: devicesKeys.list });
  }, [day, queryClient]);

  const bill = useQuery({ ...runningBillQuery(), enabled });
  const devices = useQuery({ ...devicesQuery(), enabled });
  const overview = useQuery({ ...overviewQuery(id, daily, day), enabled });
  const usual = useQuery({ ...todayUsualQuery(id, day), enabled: enabled && !daily });
  const activity = useQuery({ ...activityQuery(id), enabled: enabled && !daily });
  const alerts = useQuery({ ...recentAlertsQuery(id, daily), enabled });
  const plan = useQuery({ ...planQuery(id), enabled });
  // Only the offer to start a plan needs the forecast.
  const forecast = useQuery({ ...billForecastQuery(), enabled: enabled && plan.data === null });
  const weather = useQuery({
    ...weatherQuery(id, locale.startsWith('vi') ? 'vi' : 'en', home.data?.province),
    enabled,
  });
  usePrefetchTabs(id, daily, overview.data !== undefined);
  const core = [home, bill, devices, overview];
  const queries = [...core, alerts, ...(daily ? [] : [activity])];
  const refresh = usePullRefresh(
    enabled
      ? [
          ...queries.map((query) => query.refetch),
          // Weather, the plan and the usual-usage model are extras: their failure is not a failed refresh.
          async () => {
            await Promise.all([
              weather.refetch(),
              plan.refetch(),
              ...(daily ? [] : [usual.refetch()]),
            ]);
          },
        ]
      : [home.refetch],
    { onError: () => showSnackbar(t('money.refreshFailed')) },
  );
  const rawError = queries.find((query) => query.isError)?.error;
  const loadingHome = queries.some((query) => isHomeStillLoading(query.error));
  const blocking = core.find((query) => query.data === undefined && query.isError);
  const runningBill = vnDayKey(bill.dataUpdatedAt) === day ? bill.data : undefined;
  const deviceRows = vnDayKey(devices.dataUpdatedAt) === day ? devices.data : undefined;
  const usage = daily
    ? (runningBill?.todayKwh ?? overview.data?.todayKwh ?? null)
    : (overview.data?.todayKwh ?? (runningBill?.todayKwh || null));
  const hasUsableData =
    usage !== null || (deviceRows?.some((device) => device.todayKwh > 0) ?? false);
  const canShowMeasurements = hasUsableData || (!daily && overview.data?.watts != null);
  const reportedUsage = usage ?? 0;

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
  // Only the home blanks the data area: every other section waits for its own query.
  if (!loadingHome && !home.data && !canShowMeasurements) {
    return (
      <View className="gap-6 px-4 py-2">
        <View className="py-2">
          <HeadlineSkeleton />
        </View>
        <DeviceMixSkeleton />
      </View>
    );
  }

  const cost = usage === null ? null : (runningBill?.todayAmount ?? null);
  const withCost = cost !== null;
  const delta = usualDelta(daily || usual.isError ? null : usual.data, cyclePrice(runningBill));
  const latest = alerts.data?.recent[0];
  const latestCopy = latest ? alertCopy(latest, t, locale, daily, runningBill) : null;
  const readingsReady = usage !== null;
  const weatherPill =
    weather.isError || !weather.data ? null : weather.data === 'unset' ? (
      home.data?.role === 'owner' ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/settings/home')}
          className="min-h-12 justify-center px-2"
        >
          <Text size="sm" className="text-primary-strong">
            {t('now.setWeatherProvince')}
          </Text>
        </Pressable>
      ) : null
    ) : (
      <WeatherPill weather={weather.data} />
    );

  return (
    <ScrollView refreshControl={<RefreshControl {...refresh} />}>
      <View className="gap-6 px-4 py-2">
        {loadingHome ? (
          <Banner tone="info">{t('now.loadingHome')}</Banner>
        ) : rawError ? (
          <Banner tone="error">{errorMessage(rawError, t)}</Banner>
        ) : null}
        {readingsReady ? (
          <View className="gap-2 py-2">
            {/* The weather sits beside the first line of the headline, out of the badge row. */}
            <View className="flex-row items-start gap-2">
              <View className="flex-1">
                <Headline>
                  <Trans
                    i18nKey={withCost ? 'now.todayMoney' : 'now.todayEnergy'}
                    components={{ em: <HeadlineEm large /> }}
                    values={{
                      money: withCost ? formatCurrency(cost, locale, 'VND') : '',
                      kwh: t('plan.kwh', {
                        kwh: formatNumber(reportedUsage, locale, { maximumFractionDigits: 1 }),
                      }),
                    }}
                  />
                </Headline>
              </View>
              <View className="-mt-2">{weatherPill}</View>
            </View>
            <View className="flex-row flex-wrap items-center gap-2">
              {delta ? (
                <Badge variant={delta.kind === 'higher' ? 'warning' : 'success'}>
                  <BadgeText>
                    {delta.kind === 'asUsual'
                      ? t('now.asUsual')
                      : t(delta.money !== null ? 'now.usualCost' : 'now.usual', {
                          value: formatNumber(delta.ratio, locale, {
                            style: 'percent',
                            signDisplay: 'exceptZero',
                          }),
                          money: formatCurrency(delta.money ?? 0, locale, 'VND'),
                        })}
                  </BadgeText>
                </Badge>
              ) : null}
              {daily ? (
                <Text size="sm" className="text-muted-foreground">
                  {t('now.daily')}
                </Text>
              ) : null}
            </View>
          </View>
        ) : loadingHome ? null : overview.isPending || bill.isPending ? (
          <View className="flex-row items-start gap-2 py-2">
            <View className="flex-1">
              <HeadlineSkeleton />
            </View>
            <View className="-mt-2">{weatherPill}</View>
          </View>
        ) : (
          <EmptyState className="flex-none" title={t('now.noReadings')}>
            {weatherPill}
          </EmptyState>
        )}
        {deviceRows && (readingsReady || deviceRows.length > 0) ? (
          <DeviceMix key={`mix-${id}`} devices={deviceRows} />
        ) : devices.isLoading ? (
          <DeviceMixSkeleton />
        ) : null}
        {/* The plan is an extra like the weather: shown once loaded, never an error on Now. */}
        {plan.data !== undefined ? (
          <PlanCard plan={plan.data} bill={runningBill} forecast={forecast.data} />
        ) : null}
        <ActivityList
          key={id}
          activity={!daily && overview.data?.watts != null ? activity.data : undefined}
          devices={deviceRows ?? []}
          alert={latest}
          alertTitle={latestCopy?.title}
          daily={daily}
          loading={
            !daily && (overview.isLoading || (overview.data?.watts != null && activity.isLoading))
          }
        />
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
