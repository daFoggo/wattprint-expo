import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EmptyState } from '@/components/states/empty-state';
import { QueryState } from '@/components/states/query-state';
import { homeQuery } from '@/features/household/queries';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { ScreenHeader } from '@/screens/wappi/components/screen-header';
import { useAuthStore } from '@/stores/auth-store';
import { useCopilotThreadStore } from '@/stores/copilot-thread-store';

import { Greeting } from './components/greeting';
import { WappiWorkspace } from './components/workspace';

export function WappiScreen({ linkedConversation }: { linkedConversation?: string } = {}) {
  const { t } = useTranslation();
  const home = useQuery(homeQuery());
  const userId = useAuthStore((state) => state.user?.id);
  const tabBarInset = useTabBarInset();

  useEffect(() => {
    if (!home.data || !linkedConversation) return;
    useCopilotThreadStore.getState().setActive(home.data.id, linkedConversation);
    router.setParams({ conversationId: undefined });
  }, [home.data, linkedConversation]);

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
      ) : (
        <QueryState query={home} skeleton={<Greeting />} />
      )}
    </View>
  );
}
