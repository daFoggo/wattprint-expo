import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { UseQueryResult } from '@tanstack/react-query';

import { Banner } from '@/components/shared/banner';
import { EmptyState } from '@/components/states/empty-state';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { WappiAvatar } from '@/components/shared/wappi-avatar/wappi-avatar';
import { formatNotificationTime } from '@/features/notifications/inbox';
import type { InboxNotification } from '@/features/notifications/schemas';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import type { Me } from '@/features/profile/schemas';
import { QueryState } from '@/components/states/query-state';
import { useLocale } from '@/i18n/use-locale';

import { InboxGroups } from './inbox-groups';
import { InboxSkeleton } from './inbox-skeleton';

export function InboxBody({
  guest,
  id,
  me,
  inbox,
  refresh,
  showPermissionBanner,
  enable,
  expandedId,
  onPressRow,
}: {
  guest: boolean;
  id: string | undefined;
  me: UseQueryResult<Me>;
  inbox: UseQueryResult<InboxNotification[]>;
  refresh: ReturnType<typeof usePullRefresh>;
  showPermissionBanner: boolean;
  enable: () => void;
  expandedId: string | null;
  onPressRow: (item: InboxNotification) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { bottom } = useSafeAreaInsets();
  const rows = inbox.data ?? [];
  const permissionBanner = showPermissionBanner ? (
    <Banner tone="info">
      <View className="flex-row items-center justify-between gap-3">
        <Text size="sm" className="text-foreground flex-1">
          {t('notifications.inbox.permissionBanner')}
        </Text>
        <Button size="sm" onPress={enable}>
          <ButtonText>{t('notifications.inbox.enable')}</ButtonText>
        </Button>
      </View>
    </Banner>
  ) : null;
  const pendingBody = (
    <View className="gap-6 px-4 pt-2">
      {permissionBanner}
      <InboxSkeleton />
    </View>
  );

  if (guest) {
    return (
      <View className="flex-1 items-center justify-center gap-3 px-6">
        <EmptyState
          className="flex-none p-2"
          title={t('notifications.inbox.guestEmptyTitle')}
          art={<WappiAvatar state="playful" size={96} />}
        />
      </View>
    );
  }

  if (!id) return <QueryState query={me} skeleton={pendingBody} />;
  if (inbox.data === undefined) return <QueryState query={inbox} skeleton={pendingBody} />;

  const cachedBanner = inbox.isRefetchError ? (
    <Banner tone="error">{t('notifications.inbox.loadFailed')}</Banner>
  ) : inbox.fetchStatus === 'paused' ? (
    <Banner tone="info">
      {t('notifications.inbox.offline', {
        time: formatNotificationTime(inbox.dataUpdatedAt, locale),
      })}
    </Banner>
  ) : null;

  return (
    <ScrollView
      testID="notifications-scroll"
      className="flex-1"
      contentContainerClassName="gap-6 px-4 pt-2 flex-grow"
      contentContainerStyle={{ paddingBottom: Math.max(bottom, 24) }}
      refreshControl={
        <RefreshControl refreshing={refresh.refreshing} onRefresh={refresh.onRefresh} />
      }
    >
      {permissionBanner}

      {cachedBanner}

      {rows.length === 0 ? (
        <View className="flex-1 items-center justify-center gap-3 py-8">
          <EmptyState
            className="flex-none p-2"
            title={t('notifications.inbox.emptyTitle')}
            art={<WappiAvatar state="playful" size={96} />}
          >
            <Button
              variant={showPermissionBanner ? 'outline' : 'default'}
              onPress={() => router.push('/settings/notifications')}
            >
              <ButtonText>{t('notifications.inbox.openSettings')}</ButtonText>
            </Button>
          </EmptyState>
        </View>
      ) : (
        <InboxGroups rows={rows} expandedId={expandedId} onPressRow={onPressRow} />
      )}
    </ScrollView>
  );
}
