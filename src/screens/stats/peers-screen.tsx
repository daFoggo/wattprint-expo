import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/shared/banner';
import { DetailHeader } from '@/components/layout/detail-header';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { PreviewState } from '@/components/states/preview-state';
import { Card } from '@/components/ui/card';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { homeQuery } from '@/features/household/queries';
import { median, peerSummary } from '@/features/stats/cohort';
import { cohortQuery } from '@/features/stats/queries';
import type { Cohort } from '@/features/stats/schemas';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { errorMessage } from '@/lib/errors';
import { formatNumber } from '@/lib/format';
import { showSnackbar } from '@/stores/snackbar-store';

import { PeerScale } from '@/screens/stats/components/peer-scale';
import { SAMPLE_COHORT } from './sample';

type PeersBreakdownProps = {
  data: Cohort;
  kwh: number;
  locale: string;
};

function PeersBreakdown({ data, kwh, locale }: PeersBreakdownProps) {
  const { t } = useTranslation();
  const summary = peerSummary(kwh, data);
  const pct = formatNumber(summary.pct, locale, {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  const fmtKwh = (value: number) => `${formatNumber(Math.round(value), locale)} kWh`;

  return (
    <View className="gap-4">
      <Card>
        <Heading size="xl" bold accessibilityRole="header">
          {t(summary.more ? 'stats.peers.more' : 'stats.peers.less', { pct })}
        </Heading>
        <Text size="sm" className="text-muted-foreground">
          {t('stats.peers.comparedWith', { homes: data.homes, days: data.days })}
        </Text>
        <PeerScale
          kwh={kwh}
          cohort={data}
          locale={locale}
          yourLabel={t('stats.peers.yourHome')}
          lowLabel={t('stats.peers.lowEnd')}
          typicalLabel={t('stats.peers.typical')}
          highLabel={t('stats.peers.highEnd')}
          accessibilityLabel={t('stats.peers.scaleLabel', {
            kwh: formatNumber(Math.round(kwh), locale),
            p10: formatNumber(Math.round(data.p10), locale),
            p90: formatNumber(Math.round(data.p90), locale),
          })}
        />
      </Card>

      <ListGroup>
        <ListRow title={t('stats.peers.yourRow', { days: data.days })} value={fmtKwh(kwh)} />
        <ListRow
          title={t('stats.peers.medianRow', { homes: data.homes })}
          value={fmtKwh(median(data))}
        />
        <ListRow title={t('stats.peers.p10Row')} value={fmtKwh(data.p10)} />
        <ListRow title={t('stats.peers.p90Row')} value={fmtKwh(data.p90)} />
      </ListGroup>
    </View>
  );
}

/** The comparison on its way: verdict card with its scale, then the four figures. */
function PeersSkeleton() {
  const { t } = useTranslation();

  return (
    <View className="gap-4">
      <Card>
        <Skeleton className="gap-3">
          <Bone className="h-7 w-3/4" />
          <Bone className="h-5 w-2/3" />
          <View className="gap-3">
            <Bone className="h-5" />
            <View className="h-6 justify-center">
              <Bone className="h-3" />
            </View>
            <View className="flex-row justify-between gap-2">
              {['items-start', 'items-center', 'items-end'].map((align) => (
                <View key={align} className={align}>
                  <Bone className="h-4 w-16" />
                  <Bone className="h-4 w-12" />
                </View>
              ))}
            </View>
          </View>
        </Skeleton>
      </Card>

      <ListGroup>
        {[0, 1].map((i) => (
          <Skeleton key={i} className="min-h-14 flex-row items-center gap-3 px-4 py-2">
            <View className="flex-1">
              <Bone className="h-6 w-40" />
            </View>
            <Bone className="h-6 w-16" />
          </Skeleton>
        ))}
        <ListRow
          title={t('stats.peers.p10Row')}
          value={
            <Skeleton>
              <Bone className="h-6 w-16" />
            </Skeleton>
          }
        />
        <ListRow
          title={t('stats.peers.p90Row')}
          value={
            <Skeleton>
              <Bone className="h-6 w-16" />
            </Skeleton>
          }
        />
      </ListGroup>
    </View>
  );
}

export function StatsPeersScreen() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();

  const home = useQuery(homeQuery());
  const cohort = useQuery({ ...cohortQuery(), enabled: Boolean(home.data) });

  const { refreshing, onRefresh } = usePullRefresh(() => cohort.refetch(), {
    onError: () => showSnackbar(t('stats.refreshFailed')),
  });

  const renderBody = () => {
    if (home.data === null) return <EmptyState title={t('stats.noHome')} />;
    if (!home.data) {
      if (home.isError) {
        return <ErrorState error={home.error} onRetry={() => void home.refetch()} />;
      }
      if (home.fetchStatus === 'paused') return <OfflineState />;
    }

    if (cohort.data === undefined) {
      if (cohort.isError) {
        return <ErrorState error={cohort.error} onRetry={() => void cohort.refetch()} />;
      }
      if (cohort.fetchStatus === 'paused') return <OfflineState />;
    }

    const data = cohort.data;

    return (
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerClassName="gap-6 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: Math.max(bottom, 24) }}
      >
        {cohort.isError ? <Banner tone="error">{errorMessage(cohort.error, t)}</Banner> : null}

        {data === undefined ? (
          <PeersSkeleton />
        ) : data === null ? (
          <PreviewState
            title={t('stats.peers.tooSmallTitle')}
            description={t('stats.peers.tooSmallDescription')}
          >
            <PeersBreakdown data={SAMPLE_COHORT} kwh={SAMPLE_COHORT.kwh} locale={locale} />
          </PreviewState>
        ) : data.kwh === null ? (
          <PreviewState
            title={t('stats.peers.missingMeterTitle')}
            description={t('stats.peers.missingMeterDescription')}
          >
            <PeersBreakdown data={SAMPLE_COHORT} kwh={SAMPLE_COHORT.kwh} locale={locale} />
          </PreviewState>
        ) : (
          <PeersBreakdown data={data} kwh={data.kwh} locale={locale} />
        )}
      </ScrollView>
    );
  };

  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader
          title={t('stats.peers.title')}
          backLabel={t('stats.back')}
          onBack={() => router.back()}
        />
      </View>
      {renderBody()}
    </View>
  );
}
