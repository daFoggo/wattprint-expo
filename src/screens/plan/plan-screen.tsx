import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DetailHeader } from '@/components/detail-header';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { homeQuery } from '@/features/household/queries';
import { ApiError } from '@/lib/errors';
import { NoHome } from '@/screens/no-home';

export function PlanScreen({
  title,
  onBack,
  children,
}: {
  title: string;
  onBack?: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { bottom } = useSafeAreaInsets();
  const home = useQuery(homeQuery());
  return (
    <View className="bg-background flex-1 px-5">
      <DetailHeader
        title={title}
        backLabel={t('plan.back')}
        onBack={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/money')))}
      />
      <ScrollView
        contentContainerClassName="grow gap-4 py-5"
        contentContainerStyle={{ paddingBottom: bottom + 20 }}
      >
        <PlanQueryContent query={home}>{(data) => (data ? children : <NoHome />)}</PlanQueryContent>
      </ScrollView>
    </View>
  );
}

export function PlanQueryContent<T>({
  query,
  children,
  notFound,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
  notFound?: ReactNode;
}) {
  const retry = () => void query.refetch();
  if (query.data !== undefined) {
    return (
      <>
        {query.isError ? <ErrorState error={query.error} onRetry={retry} /> : null}
        {children(query.data)}
      </>
    );
  }
  if (query.error instanceof ApiError && query.error.status === 404 && notFound) return notFound;
  if (query.isError) return <ErrorState error={query.error} onRetry={retry} />;
  if (query.isPaused) return <OfflineState />;
  return <LoadingState />;
}
