import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DetailHeader } from '@/components/detail-header';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { Text } from '@/components/ui/text';
import { homeQuery } from '@/features/household/queries';
import type { Home } from '@/features/household/schemas';
import { errorMessage } from '@/lib/errors';
import { NoHome } from '@/screens/no-home';

export function StatsQuery<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}) {
  const { t } = useTranslation();

  if (query.data === undefined) {
    if (query.isPaused) return <OfflineState />;
    if (query.isError) {
      return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    }
    return <LoadingState />;
  }

  const message = query.isPaused
    ? t('states.pausedTitle')
    : query.isError
      ? errorMessage(query.error, t)
      : null;

  return (
    <>
      {message ? (
        <Text size="sm" selectable accessibilityLiveRegion="polite">
          {message}
        </Text>
      ) : null}
      {children(query.data)}
    </>
  );
}

export function StatsHome({ children }: { children: (home: Home) => ReactNode }) {
  const query = useQuery(homeQuery());
  return <StatsQuery query={query}>{(home) => (home ? children(home) : <NoHome />)}</StatsQuery>;
}

export function StatsDetail({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-background">
      <ScrollView contentContainerClassName="grow gap-5 px-4 pb-6">
        <DetailHeader title={title} backLabel={t('stats.back')} onBack={() => router.back()} />
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
