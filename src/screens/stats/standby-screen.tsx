import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/shared/banner';
import { BarChart } from '@/components/charts/bar-chart';
import { DetailHeader } from '@/components/layout/detail-header';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { PreviewState } from '@/components/states/preview-state';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { currentBillQuery } from '@/features/billing/queries';
import { homeQuery } from '@/features/household/queries';
import { backgroundLoad, dayLabel, type BaselineDay } from '@/features/stats/days';
import { dailyStatsQuery } from '@/features/stats/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { errorMessage } from '@/lib/errors';
import { formatCurrency, formatNumber, vnDayKey } from '@/lib/format';
import { cyclePrice } from '@/lib/pricing';
import { showSnackbar } from '@/stores/snackbar-store';

import { SAMPLE_STANDBY } from './sample';

const HOURS_IN_30_DAYS = 24 * 30;
const HOURS_PER_YEAR = 8_760;

type StandbyCardProps = {
  days: readonly BaselineDay[];
  watts: number;
  price: number | null;
  locale: string;
};

function StandbyCard({ days, watts, price, locale }: StandbyCardProps) {
  const { t } = useTranslation();
  const thirtyDayKwh = (watts * HOURS_IN_30_DAYS) / 1000;
  const yearKwh = (watts * HOURS_PER_YEAR) / 1000;
  const roundedWatts = formatNumber(Math.round(watts), locale);
  const subtitleParts = [
    price !== null
      ? t('stats.standby.per30Days', { money: formatCurrency(thirtyDayKwh * price, locale, 'VND') })
      : null,
    // One yearly figure: money when there is a price, energy otherwise.
    price !== null
      ? t('stats.standby.costPerYear', { money: formatCurrency(yearKwh * price, locale, 'VND') })
      : t('stats.standby.perYear', { kwh: formatNumber(Math.round(yearKwh), locale) }),
  ].filter(Boolean);

  return (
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
        bars={days.map((d, index) => ({
          key: d.date,
          value: d.watts,
          label:
            index === 0 || index === days.length - 1
              ? dayLabel(d.date, locale, { day: 'numeric', month: 'numeric' })
              : '',
        }))}
        target={watts}
        accessibilityLabel={t('stats.standby.chartSummary', {
          count: days.length,
          watts: roundedWatts,
        })}
      />
    </Card>
  );
}

/** The standby load on its way, and the tip that needs no data. */
function StandbySkeleton() {
  const { t } = useTranslation();

  return (
    <>
      <Card>
        <Text size="sm" className="text-muted-foreground">
          {t('stats.standby.chartTitle')}
        </Text>
        <Skeleton className="gap-3">
          <Bone className="h-[42px] w-24" />
          <Bone className="h-5 w-3/4" />
          <View className="gap-2">
            <Bone className="h-32 rounded-2xl" />
            <Bone className="h-4" />
          </View>
        </Skeleton>
      </Card>
      <StandbyTip />
    </>
  );
}

function StandbyTip() {
  const { t } = useTranslation();

  return (
    <Card>
      <Text size="md" bold className="text-foreground">
        {t('stats.standby.tipTitle')}
      </Text>
      <Text size="sm" className="text-muted-foreground">
        {t('stats.standby.tipBody')}
      </Text>
    </Card>
  );
}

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
      return (
        <View className="gap-6 px-4 pt-2">
          <StandbySkeleton />
        </View>
      );
    }

    const { baseline, now } = dailyStats.data;
    const today = vnDayKey(now);
    const last30 = baseline.filter((d) => d.date < today).slice(-30);
    const watts = backgroundLoad(baseline, now);

    return (
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerClassName="gap-6 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: Math.max(bottom, 24) }}
      >
        {dailyStats.isError ? (
          <Banner tone="error">{errorMessage(dailyStats.error, t)}</Banner>
        ) : null}

        {watts === null || last30.length === 0 ? (
          <PreviewState
            title={t('stats.standby.title')}
            description={t('stats.standby.notEnoughDays')}
          >
            <StandbyCard
              days={SAMPLE_STANDBY.days}
              watts={SAMPLE_STANDBY.watts}
              price={SAMPLE_STANDBY.price}
              locale={locale}
            />
          </PreviewState>
        ) : (
          <>
            <StandbyCard
              days={last30}
              watts={watts}
              price={cyclePrice(bill.data)}
              locale={locale}
            />

            <StandbyTip />
          </>
        )}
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
