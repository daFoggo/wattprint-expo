import { FlashList, type ListRenderItem } from '@shopify/flash-list';
import { useCallback, useMemo, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { type RefreshControlProps, View } from 'react-native';

import { ListGroup } from '@/components/shared/list-group';
import { Text } from '@/components/ui/text';
import { NotificationRow } from '@/features/notifications/components/notification-row';
import { formatNotificationTime, notificationGroups } from '@/features/notifications/inbox';
import type { InboxNotification } from '@/features/notifications/schemas';
import { useVietnamDay } from '@/hooks/use-vietnam-day';
import { useLocale } from '@/i18n/use-locale';
import { vnMidnight } from '@/lib/time';

const groupOrder = ['today', 'yesterday', 'older'] as const;
type GroupKey = (typeof groupOrder)[number];

type InboxListItem =
  | { kind: 'header'; group: GroupKey; first: boolean }
  | { kind: 'row'; item: InboxNotification; older: boolean };

const itemKey = (entry: InboxListItem) =>
  entry.kind === 'header' ? `header-${entry.group}` : entry.item.id;
const itemType = (entry: InboxListItem) => entry.kind;

function InboxRowSeparator() {
  return <View className="h-2" />;
}

export function InboxGroups({
  rows,
  expandedId,
  onPressRow,
  header,
  empty,
  paddingBottom,
  refreshControl,
}: {
  rows: InboxNotification[];
  expandedId: string | null;
  onPressRow: (item: InboxNotification) => void;
  header?: ReactElement | null;
  empty?: ReactElement | null;
  paddingBottom: number;
  refreshControl?: ReactElement<RefreshControlProps>;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const today = useVietnamDay();

  const items = useMemo<InboxListItem[]>(() => {
    const grouped = notificationGroups(rows, vnMidnight(today));
    const flat: InboxListItem[] = [];
    for (const group of groupOrder) {
      const groupItems = grouped[group];
      if (groupItems.length === 0) continue;
      flat.push({ kind: 'header', group, first: flat.length === 0 });
      for (const item of groupItems) {
        flat.push({ kind: 'row', item, older: group === 'older' });
      }
    }
    return flat;
  }, [rows, today]);

  const contentContainerStyle = useMemo(
    () => ({ paddingHorizontal: 16, paddingTop: 8, paddingBottom }),
    [paddingBottom],
  );

  const renderItem = useCallback<ListRenderItem<InboxListItem>>(
    ({ item: entry }) => {
      if (entry.kind === 'header') {
        return (
          <Text
            size="sm"
            bold
            accessibilityRole="header"
            className={`text-muted-foreground px-2 ${entry.first ? '' : 'pt-4'}`}
          >
            {t(`notifications.inbox.groups.${entry.group}`)}
          </Text>
        );
      }
      return (
        <ListGroup>
          <NotificationRow
            item={entry.item}
            expanded={expandedId === entry.item.id}
            time={formatNotificationTime(entry.item.createdAt, locale, entry.older)}
            onPress={() => onPressRow(entry.item)}
          />
        </ListGroup>
      );
    },
    [expandedId, locale, onPressRow, t],
  );

  return (
    <FlashList
      testID="notifications-scroll"
      className="flex-1"
      data={items}
      keyExtractor={itemKey}
      getItemType={itemType}
      renderItem={renderItem}
      ItemSeparatorComponent={InboxRowSeparator}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      contentContainerStyle={contentContainerStyle}
      refreshControl={refreshControl}
    />
  );
}
