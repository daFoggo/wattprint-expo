import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Trans, useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Headline, HeadlineEm } from '@/components/headline';
import { ListGroup, ListRow } from '@/components/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { Text } from '@/components/ui/text';
import { TierLadder } from '@/features/billing/components/tier-ladder';
import { billForecastQuery, currentBillQuery } from '@/features/billing/queries';
import { devicesQuery } from '@/features/devices/queries';
import { homeQuery } from '@/features/household/queries';
import { planQuery } from '@/features/plan/queries';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { formatMoneyShort, formatNumber } from '@/lib/format';
import { AppHeader } from '@/screens/app-header';
import { useTabBarStore } from '@/stores/tab-bar-store';

import { ActionCard } from './action-card';
import { LivePowerCard } from './live-power-card';

function NowContent() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const home = useQuery(homeQuery());
  const tabBarInset = useTabBarInset();
  const reportScroll = useTabBarStore((s) => s.scrolled);
  const hasHome = Boolean(home.data);
  const daily = home.data?.detail === 'daily';
  const bill = useQuery({ ...currentBillQuery(), enabled: hasHome });
  const forecast = useQuery({ ...billForecastQuery(), enabled: hasHome });
  const plan = useQuery({ ...planQuery(), enabled: hasHome });
  const devices = useQuery({ ...devicesQuery(), enabled: hasHome && !daily });
  const queries = [home, bill, forecast, plan, ...(daily ? [] : [devices])];
  const failed = queries.filter((query) => query.isError);
  const retry = () => {
    for (const query of failed) void query.refetch();
  };

  const alertsRow = (
    <ListGroup className="w-full">
      <ListRow title={t('alerts.title')} onPress={() => router.push('/alerts')} />
    </ListGroup>
  );

  if (home.data === null) {
    return (
      <ScrollView contentContainerClassName="grow">
        <EmptyState title={t('comingSoon.title')} />
        <View style={{ height: tabBarInset }} />
      </ScrollView>
    );
  }

  if (bill.data === null) {
    return (
      <EmptyState title={t('money.emptyTitle')} description={t('money.emptyDescription')}>
        {alertsRow}
      </EmptyState>
    );
  }

  if (
    !home.data ||
    !bill.data ||
    forecast.data === undefined ||
    !plan.data ||
    (!daily && !devices.data)
  ) {
    const failure = failed.find((query) => query.data === undefined);
    if (failure) return <ErrorState error={failure.error} onRetry={retry} />;
    if (queries.some((query) => query.data === undefined && query.fetchStatus === 'paused')) {
      return <OfflineState />;
    }
    return <LoadingState />;
  }

  const { kwh, tier, tiers } = bill.data;
  const prediction = forecast.data;
  if (!prediction && kwh === 0)
    return <EmptyState title={t('now.noReadings')}>{alertsRow}</EmptyState>;
  const used = formatNumber(kwh, locale, { maximumFractionDigits: 1 });
  const nextTier = prediction?.next;

  const supportingLine = [
    nextTier &&
      t('now.nextTier', {
        tier: nextTier.tier,
        date: new Intl.DateTimeFormat(locale, {
          day: 'numeric',
          month: 'numeric',
          timeZone: 'UTC',
        }).format(new Date(nextTier.on)),
      }),
    daily && t('now.daily'),
  ]
    .filter(Boolean)
    .join(' ');
  const [suggestion] = [...plan.data.suggestions].sort((a, b) => b.savingHigh - a.savingHigh);
  const liveDevices = daily || !devices.data ? [] : devices.data;

  return (
    <ScrollView
      scrollEventThrottle={16}
      onScroll={(event) => reportScroll(event.nativeEvent.contentOffset.y)}
    >
      <View className="bg-card gap-6 px-5 pb-8">
        <View className="gap-1">
          <Headline>
            {!prediction ? (
              <Trans
                i18nKey="now.noForecast"
                values={{ kwh: used }}
                components={{ em: <HeadlineEm /> }}
              />
            ) : (
              <Trans
                i18nKey="now.forecast"
                values={{ money: formatMoneyShort(prediction.amount, locale) }}
                components={{ em: <HeadlineEm /> }}
              />
            )}
          </Headline>
          {supportingLine ? (
            <Text size="sm" className="text-muted-foreground">
              {supportingLine}
            </Text>
          ) : null}
        </View>
        <TierLadder
          tiers={tiers}
          usedKwh={kwh}
          forecastKwh={prediction?.kwh ?? kwh}
          todayLabel={t('now.today')}
          endLabel={t('now.periodEnd')}
          accessibilityLabel={
            !prediction
              ? t('now.tierChartNoForecast', { tier, used })
              : t('now.tierChart', {
                  tier,
                  used,
                  forecast: formatNumber(prediction.kwh, locale, { maximumFractionDigits: 1 }),
                })
          }
        />
      </View>
      <View className="gap-3 px-4 py-3">
        {failed.length > 0 ? (
          <ErrorState className="flex-none" error={failed[0].error} onRetry={retry} />
        ) : null}
        {alertsRow}
        {suggestion ? <ActionCard suggestion={suggestion} /> : null}
        {daily ? null : <LivePowerCard devices={liveDevices} />}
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
