import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListRow } from '@/components/shared/list-group';
import { AlertCircleIcon, InboxIcon, CalendarDaysIcon, Icon } from '@/components/ui/icon';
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
  const unread = item.read_at === null;
  const collapsedBody = item.body.replace(/\s+/g, ' ').trim();
  return (
    <ListRow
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
          <View testID="notification-unread-dot" className="bg-primary size-2 rounded-full" />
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
      onPress={onPress}
    />
  );
}
