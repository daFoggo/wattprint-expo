import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { SCREEN } from '@/components/layout/spacing';
import { Banner } from '@/components/shared/banner';
import { DetailHeader } from '@/components/layout/detail-header';
import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';
import { PreviewState } from '@/components/states/preview-state';
import { pastBillsQuery } from '@/features/billing/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { errorMessage } from '@/lib/errors';
import { formatVnTime } from '@/lib/format';
import { showSnackbar } from '@/stores/snackbar-store';
import { PastBillsView } from '@/screens/money/components/past-bills-view';
import { useLocale } from '@/i18n/use-locale';

import { PastBillsSkeleton } from './components/past-bills-skeleton';
import { SAMPLE_PAST_BILLS } from './preview-data';

export function BillsScreen() {
  const { t } = useTranslation();
  const locale = useLocale();
  const past = useQuery(pastBillsQuery());
  const [selectedStart, setSelectedStart] = useState<string | null>(null);

  const { refreshing, onRefresh } = usePullRefresh(() => past.refetch(), {
    onError: () => showSnackbar(t('errors.refreshFailed')),
  });

  const renderBody = () => {
    if (past.data === undefined) {
      if (past.isError) {
        return <ErrorState error={past.error} onRetry={() => void past.refetch()} />;
      }
      if (past.fetchStatus === 'paused') return <OfflineState />;
      return (
        <View className={SCREEN}>
          <PastBillsSkeleton />
        </View>
      );
    }

    if (past.data.length === 0) {
      return (
        <ScrollView
          contentContainerClassName={SCREEN}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <PreviewState title={t('money.noPastBills')} description={t('money.noPastBillsHint')}>
            <PastBillsView bills={SAMPLE_PAST_BILLS} />
          </PreviewState>
        </ScrollView>
      );
    }

    const pausedWithCache =
      !past.isError && past.fetchStatus === 'paused' && past.dataUpdatedAt > 0;

    return (
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerClassName={SCREEN}
      >
        {past.isError ? <Banner tone="error">{errorMessage(past.error, t)}</Banner> : null}
        {pausedWithCache ? (
          <Banner tone="info">
            {t('money.offlineCached', { time: formatVnTime(past.dataUpdatedAt, locale) })}
          </Banner>
        ) : null}

        <PastBillsView
          bills={past.data}
          selectedStart={selectedStart}
          onSelect={setSelectedStart}
        />
      </ScrollView>
    );
  };

  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader
          title={t('money.pastBillsTitle')}
          backLabel={t('money.back')}
          onBack={() => router.back()}
        />
      </View>
      {renderBody()}
    </View>
  );
}
