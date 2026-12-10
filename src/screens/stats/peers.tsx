import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/banner';
import { DetailHeader } from '@/components/detail-header';
import { ListGroup, ListRow } from '@/components/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { Card } from '@/components/ui/card';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { homeQuery } from '@/features/household/queries';
import { median, peerSummary } from '@/features/stats/cohort';
import { cohortQuery } from '@/features/stats/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { errorMessage } from '@/lib/errors';
import { formatNumber } from '@/lib/format';
import { showSnackbar } from '@/stores/snackbar-store';

import { PeerScale } from './peer-scale';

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
      return <LoadingState />;
    }

    if (cohort.data === undefined) {
      if (cohort.isError) {
        return <ErrorState error={cohort.error} onRetry={() => void cohort.refetch()} />;
      }
      if (cohort.fetchStatus === 'paused') return <OfflineState />;
      return <LoadingState />;
    }

    if (cohort.data === null) {
      return (
        <EmptyState
          title={t('stats.peers.tooSmallTitle')}
          description={t('stats.peers.tooSmallDescription')}
        />
      );
    }

    const data = cohort.data;
    if (data.kwh === null) {
      return (
        <EmptyState
          title={t('stats.peers.missingMeterTitle')}
          description={t('stats.peers.missingMeterDescription')}
        />
      );
    }

    const summary = peerSummary(data.kwh, data);
    const pct = formatNumber(summary.pct, locale, {
      style: 'percent',
      maximumFractionDigits: 0,
    });
    const fmtKwh = (value: number) => `${formatNumber(Math.round(value), locale)} kWh`;

    return (
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerClassName="gap-4 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: Math.max(bottom, 24) }}
      >
        {cohort.isError ? <Banner tone="error">{errorMessage(cohort.error, t)}</Banner> : null}

        <Card>
          <Heading size="xl" bold accessibilityRole="header">
            {t(summary.more ? 'stats.peers.more' : 'stats.peers.less', { pct })}
          </Heading>
          <Text size="sm" className="text-muted-foreground">
            {t('stats.peers.comparedWith', { homes: data.homes, days: data.days })}
          </Text>
          <PeerScale
            kwh={data.kwh}
            cohort={data}
            locale={locale}
            yourLabel={t('stats.peers.yourHome')}
            lowLabel={t('stats.peers.lowEnd')}
            typicalLabel={t('stats.peers.typical')}
            highLabel={t('stats.peers.highEnd')}
            accessibilityLabel={t('stats.peers.scaleLabel', {
              kwh: formatNumber(Math.round(data.kwh), locale),
              p10: formatNumber(Math.round(data.p10), locale),
              p90: formatNumber(Math.round(data.p90), locale),
            })}
          />
        </Card>

        <ListGroup>
          <ListRow title={t('stats.peers.yourRow', { days: data.days })} value={fmtKwh(data.kwh)} />
          <ListRow
            title={t('stats.peers.medianRow', { homes: data.homes })}
            value={fmtKwh(median(data))}
          />
          <ListRow title={t('stats.peers.p10Row')} value={fmtKwh(data.p10)} />
          <ListRow title={t('stats.peers.p90Row')} value={fmtKwh(data.p90)} />
        </ListGroup>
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
