import { FlashList } from '@shopify/flash-list';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { RoundIconButton } from '@/components/shared/round-icon-button';
import { SheetHeader } from '@/components/shared/sheet-header';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
  ActionsheetScrollView,
} from '@/components/ui/actionsheet';
import { Button, ButtonText } from '@/components/ui/button';
import { EditIcon, Icon, StarIcon, TrashIcon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { historyGroups } from '@/features/copilot/history';
import type { Conversation } from '@/features/copilot/schemas';
import { VN_TIMEZONE } from '@/lib/format';

function SheetFrame({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <Actionsheet isOpen onClose={close}>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <SheetHeader title={title} onClose={close} closeLabel={t('wappi.close')} />
        {children}
      </ActionsheetContent>
    </Actionsheet>
  );
}

export function WappiSheet({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  return (
    <SheetFrame title={title} close={close}>
      <ActionsheetScrollView keyboardShouldPersistTaps="handled">
        <View className="w-full gap-3 px-4 pb-6">{children}</View>
      </ActionsheetScrollView>
    </SheetFrame>
  );
}

type Props = {
  conversations?: Conversation[];
  loading: boolean;
  paused: boolean;
  error: Error | null;
  reload: () => void;
  close: () => void;
  open: (id: string) => void;
  edit: {
    rename: (id: string, title: string, onSuccess: () => void) => void;
    pin: (id: string, pinned: boolean) => void;
    remove: (target: Conversation | 'all') => void;
  };
  busy: boolean;
  failed: boolean;
  /** Chats deleted a moment ago, still waiting for Undo. */
  deleting: ReadonlySet<string>;
  undo: (id: string) => void;
};

type Row = Conversation | { header: string };

const fold = (text: string) =>
  text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
const rowKey = (row: Row) => ('header' in row ? `header:${row.header}` : row.id);
const rowType = (row: Row) => ('header' in row ? 'header' : 'chat');

/** The history on its way, as tall as the list: a group label, then chats with their three actions. */
function HistorySkeleton({ height }: { height: number }) {
  return (
    <View style={{ height }} className="overflow-hidden">
      <Skeleton className="pt-3 pb-1">
        <Bone className="h-4 w-20" />
      </Skeleton>
      {[0, 1, 2, 3, 4].map((i) => (
        <View key={i} className="border-border min-h-12 flex-row items-center border-b">
          <Skeleton className="flex-1 flex-row items-center">
            <View className="flex-1">
              <Bone className="h-6 w-2/3" />
            </View>
            <View className="size-12 items-center justify-center">
              <Bone className="size-5" />
            </View>
          </Skeleton>
          <View className="size-12 items-center justify-center">
            <Icon as={EditIcon} />
          </View>
          <View className="size-12 items-center justify-center">
            <Icon as={TrashIcon} className="text-muted-foreground" />
          </View>
        </View>
      ))}
    </View>
  );
}

export function ConversationSheet({
  conversations,
  loading,
  paused,
  error,
  reload,
  close,
  open,
  edit,
  busy,
  failed,
  deleting,
  undo,
}: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const { height } = useWindowDimensions();
  // The sheet mounts on each open: its groups use the time it opened.
  const [now] = useState(Date.now);
  const [search, setSearch] = useState('');
  const [rename, setRename] = useState<{ id: string; title: string }>();
  const searchLabel = t('wappi.history.search');
  const query = fold(search);
  const titleFor = (row: Conversation) => row.title || t('wappi.history.untitled');
  const visible = conversations?.filter(
    (row) => !deleting.has(row.id) && fold(titleFor(row)).includes(query),
  );
  // Search ignores Vietnamese marks (dien finds Điện); groups follow the web history.
  const groupTitle = (group: string) => {
    if (!/^\d+-\d+$/.test(group)) return t(`wappi.history.groups.${group}`);
    const [year, month] = group.split('-').map(Number);
    return new Intl.DateTimeFormat(locale, {
      timeZone: VN_TIMEZONE,
      month: 'long',
      year: year === new Date(now).getFullYear() ? undefined : 'numeric',
    }).format(Date.UTC(year, month - 1, 15));
  };
  const rows = visible
    ? historyGroups(visible, now).flatMap(([group, chats]): Row[] => [
        { header: groupTitle(group) },
        ...chats,
      ])
    : undefined;
  return (
    <SheetFrame title={t('wappi.history.title')} close={close}>
      <View className="w-full gap-2 px-4 pb-4">
        <Input>
          <InputField
            aria-label={searchLabel}
            placeholder={searchLabel}
            value={search}
            onChangeText={setSearch}
          />
        </Input>
        {[...deleting].map((id) => (
          <View key={id} className="flex-row items-center justify-between gap-2">
            <Text size="sm">{t('wappi.history.deleted')}</Text>
            <Button size="sm" variant="ghost" onPress={() => undo(id)}>
              <ButtonText>{t('wappi.history.undo')}</ButtonText>
            </Button>
          </View>
        ))}
        {failed || (rows && error) ? (
          <Banner tone="error">{t(failed ? 'wappi.errors.write' : 'wappi.errors.history')}</Banner>
        ) : null}
        {loading ? (
          <HistorySkeleton height={height * 0.46} />
        ) : !rows && error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !rows && paused ? (
          <OfflineState />
        ) : (
          <View style={{ height: height * 0.46 }}>
            <FlashList
              data={rows}
              keyExtractor={rowKey}
              getItemType={rowType}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <EmptyState title={t(query ? 'wappi.history.empty' : 'wappi.history.none')} />
              }
              renderItem={({ item }) =>
                'header' in item ? (
                  <Text size="xs" bold className="pt-3 pb-1 text-muted-foreground">
                    {item.header}
                  </Text>
                ) : rename?.id === item.id ? (
                  <View className="gap-2">
                    <Input>
                      <InputField
                        aria-label={t('wappi.history.rename')}
                        value={rename.title}
                        maxLength={200}
                        onChangeText={(title) => setRename({ id: item.id, title })}
                      />
                    </Input>
                    <View className="flex-row justify-end gap-2">
                      <Button variant="ghost" onPress={() => setRename(undefined)}>
                        <ButtonText>{t('wappi.cancel')}</ButtonText>
                      </Button>
                      <Button
                        isDisabled={busy || !rename.title.trim()}
                        onPress={() => {
                          edit.rename(item.id, rename.title.trim(), () => setRename(undefined));
                        }}
                      >
                        <ButtonText>{t('wappi.save')}</ButtonText>
                      </Button>
                    </View>
                  </View>
                ) : (
                  <View className="flex-row items-center border-b border-border">
                    <Pressable
                      accessibilityRole="button"
                      className="min-h-12 flex-1 justify-center"
                      onPress={() => open(item.id)}
                    >
                      <Text numberOfLines={2}>{titleFor(item)}</Text>
                    </Pressable>
                    <RoundIconButton
                      disabled={busy}
                      accessibilityLabel={t(
                        item.pinned ? 'wappi.history.unpin' : 'wappi.history.pin',
                      )}
                      onPress={() => edit.pin(item.id, !item.pinned)}
                    >
                      <Icon
                        as={StarIcon}
                        className={item.pinned ? 'text-primary-strong' : 'text-muted-foreground'}
                      />
                    </RoundIconButton>
                    <RoundIconButton
                      disabled={busy}
                      accessibilityLabel={t('wappi.history.rename')}
                      onPress={() => setRename({ id: item.id, title: item.title ?? '' })}
                    >
                      <Icon as={EditIcon} />
                    </RoundIconButton>
                    <RoundIconButton
                      disabled={busy}
                      accessibilityLabel={t('wappi.history.delete')}
                      onPress={() => edit.remove(item)}
                    >
                      <Icon as={TrashIcon} className="text-muted-foreground" />
                    </RoundIconButton>
                  </View>
                )
              }
            />
          </View>
        )}
        {conversations?.some((row) => !deleting.has(row.id)) ? (
          <Button variant="ghost" isDisabled={busy} onPress={() => edit.remove('all')}>
            <ButtonText>{t('wappi.history.deleteAll')}</ButtonText>
          </Button>
        ) : null}
      </View>
    </SheetFrame>
  );
}
