import { FlashList, type ListRenderItem } from '@shopify/flash-list';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Button, ButtonText } from '@/components/ui/button';
import { EditIcon, Icon, TrashIcon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { conversationRows, type ConversationRow } from '@/features/copilot/chat/history';
import type { Conversation } from '@/features/copilot/schemas';
import { useLocale } from '@/i18n/use-locale';

import { WappiSheetFrame } from './wappi-sheet';
import { ConversationRenameRow, ConversationRowItem } from './conversation-row';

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

const rowKey = (row: ConversationRow) => ('header' in row ? `header:${row.header}` : row.id);
const rowType = (row: ConversationRow) => ('header' in row ? 'header' : 'chat');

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
  const { t } = useTranslation();
  const locale = useLocale();
  const { height } = useWindowDimensions();
  // The sheet mounts on each open: its groups use the time it opened.
  const [now] = useState(Date.now);
  const [search, setSearch] = useState('');
  const [rename, setRename] = useState<{ id: string; title: string }>();
  const searchLabel = t('wappi.history.search');

  const untitled = t('wappi.history.untitled');
  const rows = useMemo(
    () =>
      conversations
        ? conversationRows(conversations, deleting, search, untitled, now, locale, (group) =>
            t(`wappi.history.groups.${group}`),
          )
        : undefined,
    [conversations, deleting, search, untitled, now, locale, t],
  );

  const beginRename = useCallback((item: Conversation) => {
    setRename({ id: item.id, title: item.title ?? '' });
  }, []);
  const renderRow = useCallback<ListRenderItem<ConversationRow>>(
    ({ item }) =>
      'header' in item ? (
        <Text size="xs" bold className="pt-3 pb-1 text-muted-foreground">
          {item.header}
        </Text>
      ) : rename?.id === item.id ? (
        <ConversationRenameRow
          title={rename.title}
          busy={busy}
          onChangeTitle={(title) => setRename({ id: item.id, title })}
          onCancel={() => setRename(undefined)}
          onSave={() => edit.rename(item.id, rename.title.trim(), () => setRename(undefined))}
        />
      ) : (
        <ConversationRowItem
          item={item}
          busy={busy}
          untitled={untitled}
          open={open}
          pin={edit.pin}
          remove={edit.remove}
          rename={beginRename}
        />
      ),
    [beginRename, busy, edit, open, rename, untitled],
  );
  return (
    <WappiSheetFrame title={t('wappi.history.title')} close={close}>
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
                <EmptyState
                  title={t(search.trim() ? 'wappi.history.empty' : 'wappi.history.none')}
                />
              }
              renderItem={renderRow}
              extraData={renderRow}
            />
          </View>
        )}
        {conversations?.some((row) => !deleting.has(row.id)) ? (
          <Button variant="ghost" isDisabled={busy} onPress={() => edit.remove('all')}>
            <ButtonText>{t('wappi.history.deleteAll')}</ButtonText>
          </Button>
        ) : null}
      </View>
    </WappiSheetFrame>
  );
}
