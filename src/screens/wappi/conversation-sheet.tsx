import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { RoundIconButton } from '@/components/round-icon-button';
import { EmptyState } from '@/components/states/empty-state';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
  ActionsheetScrollView,
} from '@/components/ui/actionsheet';
import { Button, ButtonText } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import { EditIcon, Icon, StarIcon, TrashIcon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import type { Conversation } from '@/features/copilot/schemas';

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
    <Actionsheet isOpen onClose={close}>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <ActionsheetScrollView keyboardShouldPersistTaps="handled">
          <View className="w-full gap-3">
            <Heading size="lg" accessibilityRole="header">
              {title}
            </Heading>
            {children}
          </View>
        </ActionsheetScrollView>
      </ActionsheetContent>
    </Actionsheet>
  );
}

type Props = {
  conversations: Conversation[];
  close: () => void;
  open: (id: string) => void;
  edit: {
    rename: (id: string, title: string) => void;
    pin: (id: string) => void;
    delete?: (id: string) => void;
  };
  undo?: () => void;
};

const fold = (text: string) =>
  text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');

export function ConversationSheet({ conversations, close, open, edit, undo }: Props) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [rename, setRename] = useState<{ id: string; title: string }>();
  const threads = conversations
    .map((thread) => ({ ...thread, title: thread.title || t('wappi.suggest.devices') }))
    .filter(({ title }) => fold(title).includes(fold(search)))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  const searchLabel = t('wappi.history.search');

  return (
    <WappiSheet title={t('wappi.history.title')} close={close}>
      <Input>
        <InputField
          aria-label={searchLabel}
          placeholder={searchLabel}
          value={search}
          onChangeText={setSearch}
        />
      </Input>
      {undo ? (
        <View className="flex-row items-center justify-between gap-2">
          <Text accessibilityLiveRegion="polite">{t('wappi.history.deleted')}</Text>
          <Button size="sm" variant="link" onPress={undo}>
            <ButtonText>{t('wappi.history.undo')}</ButtonText>
          </Button>
        </View>
      ) : null}
      {threads.length === 0 && !undo ? <EmptyState title={t('wappi.history.empty')} /> : null}
      {threads.map(({ id, title, pinned }) =>
        rename?.id === id ? (
          <View key={id} className="gap-2">
            <Input>
              <InputField
                aria-label={t('wappi.history.rename')}
                value={rename.title}
                onChangeText={(text) => setRename({ id, title: text })}
              />
            </Input>
            <View className="flex-row justify-end gap-2">
              <Button variant="ghost" onPress={() => setRename(undefined)}>
                <ButtonText>{t('wappi.cancel')}</ButtonText>
              </Button>
              <Button
                isDisabled={!rename.title.trim()}
                onPress={() => {
                  edit.rename(id, rename.title.trim());
                  setRename(undefined);
                }}
              >
                <ButtonText>{t('wappi.save')}</ButtonText>
              </Button>
            </View>
          </View>
        ) : (
          <View key={id} className="flex-row items-center border-b border-border">
            <Pressable
              accessibilityRole="button"
              className="min-h-12 flex-1 justify-center"
              onPress={() => open(id)}
            >
              <Text numberOfLines={2}>{title}</Text>
            </Pressable>
            <RoundIconButton
              accessibilityLabel={t(pinned ? 'wappi.history.unpin' : 'wappi.history.pin')}
              onPress={() => edit.pin(id)}
            >
              <Icon
                as={StarIcon}
                className={pinned ? 'text-primary-strong' : 'text-muted-foreground'}
              />
            </RoundIconButton>
            <RoundIconButton
              accessibilityLabel={t('wappi.history.rename')}
              onPress={() => setRename({ id, title })}
            >
              <Icon as={EditIcon} />
            </RoundIconButton>
            {edit.delete ? (
              <RoundIconButton
                accessibilityLabel={t('wappi.history.delete')}
                onPress={() => edit.delete?.(id)}
              >
                <Icon as={TrashIcon} className="text-destructive" />
              </RoundIconButton>
            ) : null}
          </View>
        ),
      )}
    </WappiSheet>
  );
}
