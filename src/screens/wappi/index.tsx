import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ScreenHeader } from '@/components/screen-header';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { conversationsQuery } from '@/features/copilot/queries';
import { homeQuery } from '@/features/household/queries';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { SettingsAvatarButton } from '@/screens/app-header';
import { useMockScenarioStore } from '@/stores/mock-scenario-store';

import { WappiWorkspace } from './workspace';

export function Wappi() {
  const { t } = useTranslation();
  const home = useQuery(homeQuery());
  const history = useQuery({ ...conversationsQuery(), enabled: Boolean(home.data) });
  const scenario = useMockScenarioStore((state) => state.scenario);
  const tabBarInset = useTabBarInset();
  let content;

  if (home.data && history.data) {
    content = <WappiWorkspace key={scenario} conversations={history.data} />;
  } else if (home.data === null) {
    content = <EmptyState title={t('comingSoon.title')} />;
  } else {
    const query = home.data ? history : home;
    content = query.isError ? (
      <ErrorState error={query.error} onRetry={() => void query.refetch()} />
    ) : query.fetchStatus === 'paused' ? (
      <OfflineState />
    ) : (
      <LoadingState />
    );
  }

  return (
    // The workspace keeps its dock above the bar itself; the other states only need the space.
    <View
      testID="wappi-screen"
      className="bg-background flex-1"
      style={home.data && history.data ? undefined : { paddingBottom: tabBarInset }}
    >
      {home.data && history.data ? (
        content
      ) : (
        <>
          <View className="px-4">
            <ScreenHeader title={t('tabs.wappi')} action={<SettingsAvatarButton />} />
          </View>
          {content}
        </>
      )}
    </View>
  );
}
