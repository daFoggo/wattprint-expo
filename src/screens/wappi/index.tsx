import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ScreenHeader } from '@/components/screen-header';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { homeQuery } from '@/features/household/queries';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { useAuthStore } from '@/stores/auth-store';

import { WappiWorkspace } from './workspace';

export function Wappi() {
  const { t } = useTranslation();
  const home = useQuery(homeQuery());
  const userId = useAuthStore((state) => state.user?.id);
  const tabBarInset = useTabBarInset();

  if (home.data) {
    return (
      <WappiWorkspace
        key={`${userId ?? ''}:${home.data.id}:${home.data.detail}`}
        home={home.data}
      />
    );
  }

  return (
    <View
      testID="wappi-screen"
      className="bg-background flex-1"
      style={{ paddingBottom: tabBarInset }}
    >
      <View className="px-4">
        <ScreenHeader title={t('tabs.wappi')} />
      </View>
      {home.data === null ? (
        <EmptyState title={t('wappi.noHome')} />
      ) : home.isError ? (
        <ErrorState error={home.error} onRetry={() => void home.refetch()} />
      ) : home.fetchStatus === 'paused' ? (
        <OfflineState />
      ) : (
        <LoadingState />
      )}
    </View>
  );
}
