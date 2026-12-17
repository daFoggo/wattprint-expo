import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DetailHeader } from '@/components/layout/detail-header';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';
import { homeQuery } from '@/features/household/queries';
import { VoiceMode } from '@/screens/wappi/components/voice-mode';
import { useAuthStore } from '@/stores/auth-store';

import { VoiceConversation } from './components/voice-conversation';

const noop = () => undefined;

export function VoiceScreen({
  linkedHome,
  linkedConversation,
}: {
  linkedHome?: string;
  linkedConversation?: string;
}) {
  const { t } = useTranslation();
  const home = useQuery(homeQuery());
  const user = useAuthStore((state) => state.user?.id);
  const { bottom } = useSafeAreaInsets();
  const idleLevel = useSharedValue(0);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/wappi'));

  return (
    <View className="bg-background flex-1 px-4" style={{ paddingBottom: bottom }}>
      <DetailHeader
        backLabel={t('wappi.voice.back')}
        title={t('wappi.voice.title')}
        onBack={back}
      />
      {home.data ? (
        <VoiceConversation
          key={`${user ?? ''}:${home.data.id}:${home.data.detail}`}
          homeId={home.data.id}
          initialId={home.data.id === linkedHome ? linkedConversation : undefined}
        />
      ) : home.data === null ? (
        <EmptyState title={t('wappi.noHome')} />
      ) : home.isError ? (
        <ErrorState error={home.error} onRetry={() => void home.refetch()} />
      ) : home.fetchStatus === 'paused' ? (
        <OfflineState />
      ) : (
        <VoiceMode
          phase="idle"
          line=""
          waiting={false}
          ready={false}
          level={idleLevel}
          toggle={noop}
          endSession={noop}
        />
      )}
    </View>
  );
}
