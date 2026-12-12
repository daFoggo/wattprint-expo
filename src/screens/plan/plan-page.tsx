import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DetailHeader } from '@/components/detail-header';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { homeQuery } from '@/features/household/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';

export function usePlanHome() {
  const home = useQuery(homeQuery());
  const problem =
    home.isError && !home.data ? (
      <ErrorState error={home.error} onRetry={() => void home.refetch()} />
    ) : home.fetchStatus === 'paused' && !home.data ? (
      <OfflineState />
    ) : (
      <LoadingState />
    );
  return { homeId: home.data?.id ?? '', home: home.data, problem };
}

export function PlanPage({
  title,
  trailing,
  children,
  footer,
  tasks = [],
  backIcon = 'back',
}: {
  title: string;
  trailing?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  tasks?: Parameters<typeof usePullRefresh>[0];
  backIcon?: ComponentProps<typeof DetailHeader>['backIcon'];
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const refresh = usePullRefresh(tasks);
  return (
    <View className="bg-background flex-1 px-4" style={{ paddingBottom: insets.bottom }}>
      <DetailHeader
        title={title}
        backLabel={t(backIcon === 'close' ? 'plan.close' : 'plan.back')}
        backIcon={backIcon}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        trailing={trailing}
      />
      <ScrollView
        contentContainerClassName="grow gap-3 pt-2 pb-4"
        refreshControl={tasks.length ? <RefreshControl {...refresh} /> : undefined}
      >
        {children}
      </ScrollView>
      {footer ? <View className="pt-3">{footer}</View> : null}
    </View>
  );
}
