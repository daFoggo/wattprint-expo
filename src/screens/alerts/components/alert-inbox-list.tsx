import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { FlashList, type ListRenderItem } from '@shopify/flash-list';
import { useCallback, useMemo, type ReactElement } from 'react';

import { DeviceIcon } from '@/components/shared/device-icon';
import { ActionRow, ListGroup } from '@/components/shared/list-group';
import { Text } from '@/components/ui/text';
import {
  excessMoney,
  rowTitle,
  signalLabel,
  alertCopy,
  alertTime,
  groupAlerts,
  isModelAlert,
  alertIconType,
} from '@/features/alerts/presentation';
import { formatVnDayLabel } from '@/lib/format';
import type { Alert } from '@/features/alerts/schemas';
import type { RunningBill } from '@/features/billing/schemas';

type Section = ReturnType<typeof groupAlerts>[number];
type InboxItem = { kind: 'header'; section: Section } | { kind: 'alert'; alert: Alert };
const itemKey = (item: InboxItem) =>
  item.kind === 'header' ? `header-${item.section.title}-${item.section.resolved}` : item.alert.id;
const itemType = (item: InboxItem) => item.kind;
const inboxPadding = { paddingHorizontal: 16, paddingBottom: 32 };

function InboxSeparator() {
  return <View className="h-2" />;
}

function AlertInboxRow({
  item,
  daily,
  bill,
  onSelect,
}: {
  item: Alert;
  daily: boolean;
  bill: RunningBill | null | undefined;
  onSelect: (id: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const copy = alertCopy(item, t, locale, daily, bill);
  const unread = item.status === 'open';
  const resolved = item.status === 'resolved';
  const time = daily ? undefined : alertTime(item.ts, locale);
  const iconType = alertIconType(item);
  return (
    <ListGroup>
      <ActionRow
        title={rowTitle(item, copy.title, t)}
        subtitle={
          <Text size="sm" numberOfLines={1} className="text-muted-foreground">
            {[isModelAlert(item) && signalLabel(item, t), time].filter(Boolean).join(' · ')}
          </Text>
        }
        value={excessMoney(item, locale)}
        accessibilityLabel={[copy.title, time, unread && t('alerts.unread')]
          .concat(resolved ? t('alerts.resolved') : '')
          .filter(Boolean)
          .join(', ')}
        onPress={() => onSelect(item.id)}
        leading={<DeviceIcon type={iconType} />}
        trailing={unread ? <View className="bg-primary size-2 rounded-full" /> : 'chevron'}
      />
    </ListGroup>
  );
}

export function AlertInboxList({
  alerts,
  daily,
  bill,
  onSelect,
  refreshControl,
  header,
  empty,
  footer,
  onEndReached,
}: {
  alerts: readonly Alert[];
  daily: boolean;
  bill: RunningBill | null | undefined;
  onSelect: (id: string) => void;
  refreshControl: ReactElement;
  header?: ReactElement;
  empty?: ReactElement;
  footer?: ReactElement;
  onEndReached: () => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const data = useMemo(
    () =>
      groupAlerts(alerts).flatMap((section): InboxItem[] => [
        { kind: 'header', section },
        ...section.data.map((alert): InboxItem => ({ kind: 'alert', alert })),
      ]),
    [alerts],
  );
  const renderItem = useCallback<ListRenderItem<InboxItem>>(
    ({ item }) => {
      if (item.kind === 'alert')
        return <AlertInboxRow item={item.alert} daily={daily} bill={bill} onSelect={onSelect} />;
      const { section } = item;
      return (
        <Text size="sm" bold className="text-muted-foreground pt-2" accessibilityRole="header">
          {formatVnDayLabel(section.title, locale, {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
          {section.resolved ? ` · ${t('alerts.resolved')}` : ''}
        </Text>
      );
    },
    [bill, daily, locale, onSelect, t],
  );

  return (
    <FlashList
      data={data}
      getItemType={itemType}
      keyExtractor={itemKey}
      contentContainerStyle={inboxPadding}
      ItemSeparatorComponent={InboxSeparator}
      refreshControl={refreshControl}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.35}
      ListHeaderComponent={header ? <View className="pb-2">{header}</View> : undefined}
      ListEmptyComponent={empty}
      ListFooterComponent={
        footer ? <View className={data.length ? 'pt-2' : undefined}>{footer}</View> : undefined
      }
      renderItem={renderItem}
    />
  );
}
