import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Path } from 'react-native-svg';

import { Banner } from '@/components/shared/banner';
import { DetailHeader } from '@/components/layout/detail-header';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { RoundIconButton } from '@/components/shared/round-icon-button';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { Button, ButtonText } from '@/components/ui/button';
import {
  AlertCircleIcon,
  InboxIcon,
  CalendarDaysIcon,
  Icon,
  SettingsIcon,
  createIcon,
} from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { WappiAvatar } from '@/features/copilot/components/wappi-avatar';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
} from '@/features/notifications/hooks/use-inbox-mutations';
import { usePushPermission } from '@/features/notifications/hooks/use-push-permission';
import {
  formatNotificationTime,
  isTierWarningNotification,
  knownNotificationRoute,
  notificationGroups,
} from '@/features/notifications/inbox';
import { inboxQuery } from '@/features/notifications/queries';
import type { InboxNotification } from '@/features/notifications/schemas';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useNotificationAccount } from '@/shell/use-notification-account';
import { showSnackbar } from '@/stores/snackbar-store';

const DoneAllIcon = createIcon({
  viewBox: '0 0 24 24',
  path: (
    <>
      <Path
        d="M18 7 9.5 15.5 6 12"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="m22 7-8.5 8.5L12 14"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
});

const groupOrder = ['today', 'yesterday', 'older'] as const;

function NotificationTile({ item }: { item: InboxNotification }) {
  if (isTierWarningNotification(item)) {
    return (
      <View className="bg-warning/15 h-10 w-10 items-center justify-center rounded-2xl">
        <Icon as={AlertCircleIcon} size="md" className="text-warning-strong" />
      </View>
    );
  }
  const icon =
    item.kind === 'weekly' ? CalendarDaysIcon : item.kind === 'alert' ? AlertCircleIcon : InboxIcon;
  return (
    <View className="bg-muted h-10 w-10 items-center justify-center rounded-2xl">
      <Icon as={icon} size="md" className="text-muted-foreground" />
    </View>
  );
}

/** One day group: its heading, then tall rows with a tile, two lines and the time. */
function InboxSkeleton() {
  return (
    <Skeleton className="gap-2">
      <View className="px-2">
        <Bone className="h-5 w-20" />
      </View>
      <ListGroup>
        {[0, 1, 2, 3].map((row) => (
          <View key={row} className="min-h-16 flex-row items-center gap-3 px-4 py-2">
            <Bone className="size-10 rounded-2xl" />
            <View className="flex-1 gap-1">
              <Bone className="h-6 w-40" />
              <Bone className="h-5 w-52" />
            </View>
            <Bone className="h-4 w-10" />
          </View>
        ))}
      </ListGroup>
    </Skeleton>
  );
}

export type NotificationsScreenProps = {
  initialExpandedId?: string;
};

export function NotificationsScreen({ initialExpandedId }: NotificationsScreenProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const { bottom } = useSafeAreaInsets();
  const { id, guest, me } = useNotificationAccount();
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

  const renderBody = () => {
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

    if (!id) {
      if (me.isError) return <ErrorState error={me.error} onRetry={() => void me.refetch()} />;
      if (me.fetchStatus === 'paused') return <OfflineState />;
      return pendingBody;
    }

    if (inbox.data === undefined) {
      if (inbox.isError) {
        return <ErrorState error={inbox.error} onRetry={() => void inbox.refetch()} />;
      }
      if (inbox.fetchStatus === 'paused') return <OfflineState />;
      return pendingBody;
    }

    const grouped = notificationGroups(rows);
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
          groupOrder.map((group) => {
            const items = grouped[group];
            if (items.length === 0) return null;
            return (
              <View key={group} className="gap-2">
                <Text
                  size="sm"
                  bold
                  accessibilityRole="header"
                  className="text-muted-foreground px-2"
                >
                  {t(`notifications.inbox.groups.${group}`)}
                </Text>
                <ListGroup>
                  {items.map((item) => {
                    const unread = item.read_at === null;
                    const expanded = expandedId === item.id;
                    const time = formatNotificationTime(item.created_at, locale, group === 'older');
                    const collapsedBody = item.body.replace(/\s+/g, ' ').trim();
                    return (
                      <ListRow
                        key={item.id}
                        size="tall"
                        leading={<NotificationTile item={item} />}
                        title={item.title}
                        titleWeight={unread ? 'bold' : 'regular'}
                        subtitle={expanded ? item.body : collapsedBody}
                        subtitleLines={expanded ? undefined : 1}
                        value={
                          <Text size="xs" className="text-muted-foreground">
                            {time}
                          </Text>
                        }
                        trailing={
                          unread ? (
                            <View
                              testID="notification-unread-dot"
                              className="bg-primary size-2 rounded-full"
                            />
                          ) : (
                            'none'
                          )
                        }
                        accessibilityLabel={[
                          item.title,
                          item.body,
                          time,
                          unread ? t('notifications.inbox.unread') : null,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                        onPress={() => handlePressRow(item)}
                      />
                    );
                  })}
                </ListGroup>
              </View>
            );
          })
        )}
      </ScrollView>
    );
  };

  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader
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
        />
      </View>
      {renderBody()}
    </View>
  );
}

export default NotificationsScreen;
