import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ActionRow } from '@/components/shared/list-group';
import {
  AlertCircleIcon,
  CalendarDaysIcon,
  CheckCircleIcon,
  Icon,
  InboxIcon,
  MessageCircleIcon,
} from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { isTierWarningNotification } from '@/features/notifications/inbox';
import type { InboxNotification } from '@/features/notifications/schemas';

function NotificationTile({ item }: { item: InboxNotification }) {
  if (isTierWarningNotification(item)) {
    return (
      <View className="bg-warning/15 h-10 w-10 items-center justify-center rounded-2xl">
        <Icon as={AlertCircleIcon} size="md" className="text-warning-strong" />
      </View>
    );
  }
  if (item.kind === 'wappi' || item.kind === 'plan_checkin') {
    const icon = item.kind === 'wappi' ? MessageCircleIcon : CheckCircleIcon;
    return (
      <View
        testID={`notification-icon-${item.kind}`}
        className="bg-primary/15 h-10 w-10 items-center justify-center rounded-2xl"
      >
        <Icon as={icon} size="md" className="text-primary-strong" />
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
export function NotificationRow({
  item,
  expanded,
  time,
  onPress,
}: {
  item: InboxNotification;
  expanded: boolean;
  time: string;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const unread = item.readAt === null;
  const collapsedBody = item.body.replace(/\s+/g, ' ').trim();
  const kindLabel =
    item.kind === 'wappi'
      ? t('notifications.inbox.kinds.wappi')
      : item.kind === 'plan_checkin'
        ? t('notifications.inbox.kinds.plan_checkin')
        : null;
  const titleText = (
    <Text
      size="md"
      className={unread ? 'text-foreground font-bold' : 'text-foreground font-normal'}
    >
      {item.title}
    </Text>
  );
  return (
    <ActionRow
      size="tall"
      leading={<NotificationTile item={item} />}
      title={
        kindLabel ? (
          <View className="gap-1">
            <Text size="xs" bold className="text-primary-strong">
              {kindLabel}
            </Text>
            {titleText}
          </View>
        ) : (
          titleText
        )
      }
      subtitle={
        <Text size="sm" numberOfLines={expanded ? undefined : 1} className="text-muted-foreground">
          {expanded ? item.body : collapsedBody}
        </Text>
      }
      value={
        <Text size="xs" className="text-muted-foreground">
          {time}
        </Text>
      }
      trailing={
        unread ? (
          <View testID="notification-unread-dot" className="bg-primary size-2 rounded-full" />
        ) : (
          'none'
        )
      }
      accessibilityLabel={[
        kindLabel,
        item.title,
        item.body,
        time,
        unread ? t('notifications.inbox.unread') : null,
      ]
        .filter(Boolean)
        .join(', ')}
      onPress={onPress}
    />
  );
}
