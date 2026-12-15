import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListGroup } from '@/components/shared/list-group';
import { Text } from '@/components/ui/text';
import { formatNotificationTime, notificationGroups } from '@/features/notifications/inbox';
import type { InboxNotification } from '@/features/notifications/schemas';
import { NotificationRow } from '@/features/notifications/components/notification-row';
import { useLocale } from '@/i18n/use-locale';

const groupOrder = ['today', 'yesterday', 'older'] as const;
export function InboxGroups({
  rows,
  expandedId,
  onPressRow,
}: {
  rows: InboxNotification[];
  expandedId: string | null;
  onPressRow: (item: InboxNotification) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const grouped = notificationGroups(rows);
  return (
    <>
      {groupOrder.map((group) => {
        const items = grouped[group];
        if (items.length === 0) return null;
        return (
          <View key={group} className="gap-2">
            <Text size="sm" bold accessibilityRole="header" className="text-muted-foreground px-2">
              {t(`notifications.inbox.groups.${group}`)}
            </Text>
            <ListGroup>
              {items.map((item) => (
                <NotificationRow
                  key={item.id}
                  item={item}
                  expanded={expandedId === item.id}
                  time={formatNotificationTime(item.createdAt, locale, group === 'older')}
                  onPress={() => onPressRow(item)}
                />
              ))}
            </ListGroup>
          </View>
        );
      })}
    </>
  );
}
