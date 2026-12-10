import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/banner';
import { BarChart } from '@/components/bar-chart';
import { DetailHeader } from '@/components/detail-header';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { currentBillQuery } from '@/features/billing/queries';
import { homeQuery } from '@/features/household/queries';
import { backgroundLoad, dayLabel } from '@/features/stats/days';
import { dailyStatsQuery } from '@/features/stats/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { errorMessage } from '@/lib/errors';
import { formatMoneyShort, formatNumber, vnDayKey } from '@/lib/format';
import { showSnackbar } from '@/stores/snackbar-store';

const HOURS_PER_CYCLE = 24 * 30;
const HOURS_PER_YEAR = 8_760;

export function StatsStandbyScreen() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();

  const home = useQuery(homeQuery());
  const hasHome = Boolean(home.data);
  const daily = home.data?.detail === 'daily';

  const dailyStats = useQuery({ ...dailyStatsQuery(daily), enabled: hasHome && !daily });
  const bill = useQuery({ ...currentBillQuery(), enabled: hasHome && !daily });

  const { refreshing, onRefresh } = usePullRefresh(
    daily ? [() => home.refetch()] : [() => dailyStats.refetch(), () => bill.refetch()],
    { onError: () => showSnackbar(t('stats.refreshFailed')) },
  );

  const renderBody = () => {
    if (home.data === null) return <EmptyState title={t('stats.noHome')} />;
    if (!home.data) {
      if (home.isError) {
        return <ErrorState error={home.error} onRetry={() => void home.refetch()} />;
      }
      if (home.fetchStatus === 'paused') return <OfflineState />;
      return <LoadingState />;
    }

    if (daily) {
      return (
        <EmptyState
          title={t('stats.standby.title')}
          description={t('stats.standby.dailyBlocked')}
        />
      );
    }

    if (!dailyStats.data) {
      if (dailyStats.isError) {
        return <ErrorState error={dailyStats.error} onRetry={() => void dailyStats.refetch()} />;
      }
      if (dailyStats.fetchStatus === 'paused') return <OfflineState />;
      return <LoadingState />;
    }

    const { baseline, now } = dailyStats.data;
    const today = vnDayKey(now);
    const last30 = baseline.filter((d) => d.date < today).slice(-30);
    const watts = backgroundLoad(baseline, now);

    if (watts === null || last30.length === 0) {
      return (
        <EmptyState
          title={t('stats.standby.title')}
          description={t('stats.standby.notEnoughDays')}
        />
      );
    }

    const price = bill.data && bill.data.kwh > 0 ? bill.data.amountTotal / bill.data.kwh : null;
    const cycleKwh = (watts * HOURS_PER_CYCLE) / 1000;
    const yearKwh = (watts * HOURS_PER_YEAR) / 1000;
    const roundedWatts = formatNumber(Math.round(watts), locale);
    const subtitleParts = [
      price !== null
        ? t('stats.standby.perCycle', { money: formatMoneyShort(cycleKwh * price, locale) })
        : null,
      t('stats.standby.perYear', { kwh: formatNumber(Math.round(yearKwh), locale) }),
      price !== null
        ? t('stats.standby.costPerYear', { money: formatMoneyShort(yearKwh * price, locale) })
        : null,
    ].filter(Boolean);

    return (
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerClassName="gap-4 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: Math.max(bottom, 24) }}
      >
        {dailyStats.isError ? (
          <Banner tone="error">{errorMessage(dailyStats.error, t)}</Banner>
        ) : null}

        <Card>
          <Text size="sm" className="text-muted-foreground">
            {t('stats.standby.chartTitle')}
          </Text>
          <Text size="3xl" bold className="text-foreground tabular-nums">
            {`${roundedWatts} W`}
          </Text>
          <Text size="sm" className="text-muted-foreground tabular-nums">
            {subtitleParts.join(' · ')}
          </Text>
          <BarChart
            bars={last30.map((d, index) => ({
              key: d.date,
              value: d.watts,
              label:
                index === 0 || index === last30.length - 1
                  ? dayLabel(d.date, locale, { day: 'numeric', month: 'numeric' })
                  : '',
            }))}
            target={watts}
            accessibilityLabel={t('stats.standby.chartSummary', {
              count: last30.length,
              watts: roundedWatts,
            })}
          />
        </Card>

        <Card>
          <Text size="md" bold className="text-foreground">
            {t('stats.standby.tipTitle')}
          </Text>
          <Text size="sm" className="text-muted-foreground">
            {t('stats.standby.tipBody')}
          </Text>
        </Card>
      </ScrollView>
    );
  };

  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader
          title={t('stats.standby.title')}
          backLabel={t('stats.back')}
          onBack={() => router.back()}
        />
      </View>
      {renderBody()}
    </View>
  );
}
