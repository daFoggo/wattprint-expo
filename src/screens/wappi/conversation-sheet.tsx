import { FlashList } from '@shopify/flash-list';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';

import { Banner } from '@/components/banner';
import { RoundIconButton } from '@/components/round-icon-button';
import { SheetHeader } from '@/components/sheet-header';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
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
import type { Conversation } from '@/features/copilot/schemas';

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
};

const fold = (text: string) =>
  text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
const rowKey = (row: Conversation) => row.id;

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
}: Props) {
  const { t } = useTranslation();
  const { height } = useWindowDimensions();
  const [search, setSearch] = useState('');
  const [rename, setRename] = useState<{ id: string; title: string }>();
  const searchLabel = t('wappi.history.search');
  const query = fold(search);
  const titleFor = (row: Conversation) => row.title || t('wappi.history.untitled');
  const rows = conversations
    ?.filter((row) => fold(titleFor(row)).includes(query))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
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
        {failed || (rows && error) ? (
          <Banner tone="error">{t(failed ? 'wappi.errors.write' : 'wappi.errors.history')}</Banner>
        ) : null}
        {loading ? (
          <LoadingState />
        ) : !rows && error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !rows && paused ? (
          <OfflineState />
        ) : (
          <View style={{ height: height * 0.46 }}>
            <FlashList
              data={rows}
              keyExtractor={rowKey}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={<EmptyState title={t('wappi.history.empty')} />}
              renderItem={({ item }) =>
                rename?.id === item.id ? (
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
                      <Icon as={TrashIcon} className="text-destructive" />
                    </RoundIconButton>
                  </View>
                )
              }
            />
          </View>
        )}
        {conversations?.length ? (
          <Button variant="destructive" isDisabled={busy} onPress={() => edit.remove('all')}>
            <ButtonText>{t('wappi.history.deleteAll')}</ButtonText>
          </Button>
        ) : null}
      </View>
    </SheetFrame>
  );
}
