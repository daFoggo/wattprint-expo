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
import { ChevronRightIcon, Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { alertCopy } from '@/features/alerts/presentation';
import { recentAlertsQuery } from '@/features/alerts/queries';
import { runningBillQuery } from '@/features/billing/queries';
import { devicesQuery } from '@/features/devices/queries';
import {
  activityQuery,
  overviewQuery,
  usualDeltaQuery,
  yesterdayQuery,
} from '@/features/energy/queries';
import { isHomeStillLoading } from '@/features/household/home-loading';
import { homeQuery } from '@/features/household/queries';
import { saving } from '@/features/plan/math';
import { planQuery } from '@/features/plan/queries';
import { weatherQuery } from '@/features/weather/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { ApiError, errorMessage } from '@/lib/errors';
import { formatCurrency, formatNumber, vnDayKey } from '@/lib/format';
import { AppHeader } from '@/screens/app-header';
import { showSnackbar } from '@/stores/snackbar-store';

import { ActivityList } from './activity-list';
import { DeviceMix } from './device-mix';
import { PlanCard } from './plan-card';
import { WeatherPill } from './weather-pill';

function NowContent() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const home = useQuery(homeQuery());
  const tabBarInset = useTabBarInset();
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
  const plan = useQuery({ ...planQuery(id), enabled });
  const weather = useQuery({ ...weatherQuery(id, locale.startsWith('vi') ? 'vi' : 'en'), enabled });
  const core = [home, bill, devices, daily ? yesterday : overview];
  const queries = [...core, alerts, ...(daily ? [] : [activity, usual])];
  const reported = queries.filter((query) => query !== usual);
  const usualUnavailable = usual.error instanceof ApiError && usual.error.status >= 500;
  const refresh = usePullRefresh(
    enabled
      ? [
          ...reported.map((query) => query.refetch),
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
  const rawError = queries.find(
    (query) => query.isError && !(query === usual && usualUnavailable),
  )?.error;
  const loadingHome = queries.some((query) => query !== usual && isHomeStillLoading(query.error));
  const blocking = core.find((query) => query.data === undefined && query.isError);
  const dayData = daily ? yesterday.data : overview.data?.todayKwh;
  const usage = dayData ?? (daily ? null : bill.data?.todayKwh || null);
  const hasUsableData =
    usage !== null || (devices.data?.some((device) => device.todayKwh > 0) ?? false);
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
  const latest = alerts.data?.recent[0];
  const latestCopy = latest ? alertCopy(latest, t, locale, daily) : null;
  const readingsReady = usage !== null;
  const weatherPill =
    weather.data && !weather.isError ? <WeatherPill weather={weather.data} /> : null;

  return (
    <ScrollView refreshControl={<RefreshControl {...refresh} />}>
      <View className="gap-3 px-4 py-3">
        {loadingHome ? (
          <Banner tone="info">{t('now.loadingHome')}</Banner>
        ) : rawError ? (
          <Banner tone="error">{errorMessage(rawError, t)}</Banner>
        ) : null}
        {readingsReady ? (
          <View className="gap-2 px-1 py-2">
            {/* The weather sits beside the first line of the headline, out of the badge row. */}
            <View className="flex-row items-start gap-2">
              <View className="flex-1">
                <Headline>
                  <Trans
                    i18nKey={titleKey}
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
              {daily ? (
                <Text size="sm" className="text-muted-foreground">
                  {t('now.daily')}
                </Text>
              ) : null}
            </View>
          </View>
        ) : !loadingHome ? (
          <EmptyState
            className="flex-none"
            title={t(daily ? 'now.noDailyReadings' : 'now.noReadings')}
          >
            {weatherPill}
          </EmptyState>
        ) : null}
        {latestCopy && latest ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={latestCopy.title}
            onPress={() => router.push('/alerts')}
          >
            <Banner tone={latest.severity === 'info' ? 'info' : 'warning'}>
              <View className="flex-row items-center gap-2">
                <Text size="sm" bold className="flex-1" numberOfLines={2}>
                  {latestCopy.title}
                </Text>
                <Icon as={ChevronRightIcon} size="md" className="text-muted-foreground" />
              </View>
            </Banner>
          </Pressable>
        ) : null}
        {/* The plan is an extra like the weather: shown once loaded, never an error on Now. */}
        {plan.data !== undefined ? <PlanCard plan={plan.data} /> : null}
        {devices.data && (readingsReady || devices.data.length > 0) ? (
          <DeviceMix key={`mix-${id}`} devices={devices.data} daily={daily} />
        ) : null}
        {/* One way into the alerts: the banner, or this row when there is nothing to announce. */}
        {latestCopy ? null : (
          <ListGroup>
            <ListRow title={t('alerts.title')} onPress={() => router.push('/alerts')} />
          </ListGroup>
        )}
        {!daily && activity.data ? (
          <ActivityList key={id} activity={activity.data} devices={devices.data ?? []} />
        ) : null}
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
