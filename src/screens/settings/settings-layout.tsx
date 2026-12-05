import type { UseQueryResult } from '@tanstack/react-query';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { DetailHeader } from '@/components/detail-header';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { Heading } from '@/components/ui/heading';

export function SettingsLayout({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <ScrollView
      className="bg-background flex-1"
      contentContainerClassName="gap-4 px-5 pb-safe-offset-5"
      keyboardShouldPersistTaps="handled"
    >
      <DetailHeader
        backLabel={t('mock.back')}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
      <Heading size="3xl" bold accessibilityRole="header">
        {title}
      </Heading>
      {children}
    </ScrollView>
  );
}

export function SettingsQuery<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}) {
  const retry = () => void query.refetch();
  const error = query.isError && <ErrorState error={query.error} onRetry={retry} />;
  if (query.data === undefined) {
    if (query.fetchStatus === 'paused') return <OfflineState />;
    return error || <LoadingState />;
  }
  return (
    <View className="gap-4">
      {error}
      {children(query.data)}
    </View>
  );
}
