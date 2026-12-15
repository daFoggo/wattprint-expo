import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { knownNotificationRoute } from '@/lib/feature-routes';
import { DoneAllIcon } from '@/components/shared/icons';
import { RoundIconButton } from '@/components/shared/round-icon-button';
import { Icon, SettingsIcon } from '@/components/ui/icon';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
} from '@/features/notifications/hooks/use-inbox-mutations';
import { usePushPermission } from '@/features/notifications/hooks/use-push-permission';
import { inboxQuery } from '@/features/notifications/queries';
import type { InboxNotification } from '@/features/notifications/schemas';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useCurrentAccount } from '@/features/profile/hooks/use-current-account';
import { showSnackbar } from '@/stores/snackbar-store';
import { DetailScreen } from '@/components/layout/detail-screen';

import { InboxBody } from './components/inbox-body';

type NotificationsScreenProps = {
  initialExpandedId?: string;
};

export function NotificationsScreen({ initialExpandedId }: NotificationsScreenProps) {
  const { t } = useTranslation();
  const { notificationId: id, guest, me } = useCurrentAccount();
  const { supported, permission, enable } = usePushPermission(Boolean(id));
  const inbox = useQuery(inboxQuery(Boolean(id)));
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const [expandedId, setExpandedId] = useState<string | null>(initialExpandedId ?? null);
  const [prevInitialExpandedId, setPrevInitialExpandedId] = useState(initialExpandedId);
  if (initialExpandedId !== prevInitialExpandedId) {
    setPrevInitialExpandedId(initialExpandedId);
    if (initialExpandedId) setExpandedId(initialExpandedId);
  }

  const refresh = usePullRefresh(() => inbox.refetch(), {
    onError: () => showSnackbar(t('notifications.inbox.reloadFailed')),
  });

  const rows = inbox.data ?? [];
  const hasUnread = rows.some((item) => item.read_at === null);
  const showPermissionBanner =
    !guest && supported && permission !== undefined && permission !== 'on';

  const handleReadAll = () => {
    if (!hasUnread || markAllRead.isPending) return;
    markAllRead.mutate(undefined, {
      onSuccess: () => showSnackbar(t('notifications.inbox.readAllDone')),
      onError: () => showSnackbar(t('notifications.inbox.actionFailed')),
    });
  };

  const handlePressRow = (item: InboxNotification) => {
    if (item.read_at === null) {
      markRead.mutate(item.id, {
        onError: () => showSnackbar(t('notifications.inbox.actionFailed')),
      });
    }
    const route = knownNotificationRoute(item.target);
    if (route) {
      router.push(route);
      return;
    }
    setExpandedId((current) => (current === item.id ? null : item.id));
  };

  return (
    <DetailScreen
      onBack={() => router.back()}
      backLabel={t('notifications.back')}
      title={t('notifications.title')}
      trailing={
        guest ? undefined : (
          <View className="flex-row items-center gap-2">
            <RoundIconButton
              accessibilityLabel={t('notifications.inbox.readAll')}
              disabled={!hasUnread || markAllRead.isPending}
              onPress={handleReadAll}
            >
              <Icon
                as={DoneAllIcon}
                size="lg"
                className={hasUnread ? 'text-foreground' : 'text-muted-foreground'}
              />
            </RoundIconButton>
            <RoundIconButton
              accessibilityLabel={t('notifications.inbox.settings')}
              onPress={() => router.push('/settings/notifications')}
            >
              <Icon as={SettingsIcon} size="lg" />
            </RoundIconButton>
          </View>
        )
      }
    >
      <InboxBody
        guest={guest}
        id={id}
        me={me}
        inbox={inbox}
        refresh={refresh}
        showPermissionBanner={showPermissionBanner}
        enable={enable}
        expandedId={expandedId}
        onPressRow={handlePressRow}
      />
    </DetailScreen>
  );
}
