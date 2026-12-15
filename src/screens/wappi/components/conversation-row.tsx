import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { RoundIconButton } from '@/components/shared/round-icon-button';
import { Button, ButtonText } from '@/components/ui/button';
import { EditIcon, Icon, StarIcon, TrashIcon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import type { Conversation } from '@/features/copilot/schemas';

type RowActions = {
  pin: (id: string, pinned: boolean) => void;
  remove: (target: Conversation) => void;
};

export const ConversationRowItem = memo(function ConversationRowItem({
  item,
  busy,
  untitled,
  open,
  pin,
  remove,
  rename,
}: {
  item: Conversation;
  busy: boolean;
  untitled: string;
  open: (id: string) => void;
  rename: (item: Conversation) => void;
} & RowActions) {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-center border-b border-border">
      <Pressable
        accessibilityRole="button"
        className="min-h-12 flex-1 justify-center"
        onPress={() => open(item.id)}
      >
        <Text numberOfLines={2}>{item.title || untitled}</Text>
      </Pressable>
      <RoundIconButton
        disabled={busy}
        accessibilityLabel={t(item.pinned ? 'wappi.history.unpin' : 'wappi.history.pin')}
        onPress={() => pin(item.id, !item.pinned)}
      >
        <Icon
          as={StarIcon}
          className={item.pinned ? 'text-primary-strong' : 'text-muted-foreground'}
        />
      </RoundIconButton>
      <RoundIconButton
        disabled={busy}
        accessibilityLabel={t('wappi.history.rename')}
        onPress={() => rename(item)}
      >
        <Icon as={EditIcon} />
      </RoundIconButton>
      <RoundIconButton
        disabled={busy}
        accessibilityLabel={t('wappi.history.delete')}
        onPress={() => remove(item)}
      >
        <Icon as={TrashIcon} className="text-muted-foreground" />
      </RoundIconButton>
    </View>
  );
});

export function ConversationRenameRow({
  title,
  busy,
  onChangeTitle,
  onCancel,
  onSave,
}: {
  title: string;
  busy: boolean;
  onChangeTitle: (title: string) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const { t } = useTranslation();
  return (
    <View className="gap-2">
      <Input>
        <InputField
          aria-label={t('wappi.history.rename')}
          value={title}
          maxLength={200}
          onChangeText={onChangeTitle}
        />
      </Input>
      <View className="flex-row justify-end gap-2">
        <Button variant="ghost" onPress={onCancel}>
          <ButtonText>{t('wappi.cancel')}</ButtonText>
        </Button>
        <Button isDisabled={busy || !title.trim()} onPress={onSave}>
          <ButtonText>{t('wappi.save')}</ButtonText>
        </Button>
      </View>
    </View>
  );
}
