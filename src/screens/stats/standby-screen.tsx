import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { standbyEstimates } from '@/features/energy/days';
import { Banner } from '@/components/shared/banner';
import { BarChart } from '@/components/charts/bar-chart';
import { DetailScreen } from '@/components/layout/detail-screen';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { PreviewState } from '@/components/states/preview-state';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { currentBillQuery } from '@/features/billing/queries';
import { homeQuery } from '@/features/household/queries';
import { awayBandsForDays } from '@/features/energy/away';
import { backgroundLoad, dayLabel, type BaselineDay } from '@/features/energy/days';
import { awayPeriodsQuery, dailyStatsQuery } from '@/features/energy/queries';
import type { AwayPeriod } from '@/features/energy/schemas';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { errorMessage } from '@/lib/errors';
import { formatCurrency, formatNumber, vnDayKey } from '@/lib/format';
import { cyclePrice } from '@/lib/domain/pricing';
import { showSnackbar } from '@/stores/snackbar-store';
import { useLocale } from '@/i18n/use-locale';

import { homeGuard } from './components/home-guard';
import { sampleStandby } from './preview-data';

type StandbyCardProps = {
  days: readonly BaselineDay[];
  watts: number;
  price: number | null;
  locale: string;
  awayPeriods?: readonly AwayPeriod[];
};

function StandbyCard({ days, watts, price, locale, awayPeriods }: StandbyCardProps) {
  const { t } = useTranslation();
  const { thirtyDayCost, yearCost, yearKwh } = standbyEstimates(watts, price);
  const roundedWatts = formatNumber(Math.round(watts), locale);
  const awayLabel = t('stats.away.label');
  const awayBands = awayBandsForDays(awayPeriods, days[0]?.date, days[days.length - 1]?.date).map(
    (band) => ({ ...band, label: awayLabel }),
  );
  const subtitleParts = [
    thirtyDayCost !== null
      ? t('stats.standby.per30Days', { money: formatCurrency(thirtyDayCost, locale, 'VND') })
      : null,
    // One yearly figure: money when there is a price, energy otherwise.
    yearCost !== null
      ? t('stats.standby.costPerYear', { money: formatCurrency(yearCost, locale, 'VND') })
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
        rangeBands={awayBands}
        accessibilityLabel={t('stats.standby.chartSummary', {
          count: days.length,
          watts: roundedWatts,
        })}
      />
      {awayBands.length > 0 ? (
        <Text size="xs" className="text-muted-foreground">
          {t('stats.away.standby')}
        </Text>
      ) : null}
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
  const { t } = useTranslation();
  const locale = useLocale();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();

  const home = useQuery(homeQuery());
  const hasHome = Boolean(home.data);
  const daily = home.data?.detail === 'daily';

  const dailyStats = useQuery({
    ...dailyStatsQuery(home.data?.id ?? '', daily),
    enabled: hasHome && !daily,
  });
  const away = useQuery({
    ...awayPeriodsQuery(home.data?.id ?? '', daily),
    enabled: hasHome && !daily,
  });
  const bill = useQuery({ ...currentBillQuery(), enabled: hasHome && !daily });

  const { refreshing, onRefresh } = usePullRefresh(
    daily
      ? [() => home.refetch()]
      : [
          () => dailyStats.refetch(),
          () => bill.refetch(),
          () => away.refetch().then(() => undefined),
        ],
    { onError: () => showSnackbar(t('stats.refreshFailed')) },
  );

  const renderBody = () => {
    const blocked = homeGuard(home, t('stats.noHome'));
    if (blocked) return blocked;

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
    const sample = watts === null || last30.length === 0 ? sampleStandby() : null;
    return (
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerClassName="gap-6 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: Math.max(bottom, 24) }}
      >
        {dailyStats.isError ? (
          <Banner tone="error">{errorMessage(dailyStats.error, t)}</Banner>
        ) : null}

        {sample || watts === null ? (
          <PreviewState
            title={t('stats.standby.title')}
            description={t('stats.standby.notEnoughDays')}
          >
            {sample ? (
              <StandbyCard
                days={sample.days}
                watts={sample.watts}
                price={sample.price}
                locale={locale}
              />
            ) : null}
          </PreviewState>
        ) : (
          <>
            <StandbyCard
              days={last30}
              watts={watts}
              price={cyclePrice(bill.data)}
              locale={locale}
              awayPeriods={away.data}
            />

            <StandbyTip />
          </>
        )}
      </ScrollView>
    );
  };

  return (
    <DetailScreen
      title={t('stats.standby.title')}
      backLabel={t('stats.back')}
      onBack={() => router.back()}
    >
      {renderBody()}
    </DetailScreen>
  );
}
