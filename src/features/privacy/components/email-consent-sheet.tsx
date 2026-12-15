import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListGroup } from '@/components/shared/list-group';
import { SheetHeader } from '@/components/shared/sheet-header';
import { SwitchRow } from '@/components/shared/switch-row';
import { BottomSheet } from '@/components/shared/bottom-sheet';
import { Text } from '@/components/ui/text';

export function EmailConsentSheet({
  open,
  onClose,
  granted,
  disabled,
  onToggle,
}: {
  open: boolean;
  onClose: () => void;
  granted: boolean;
  disabled: boolean;
  onToggle: (granted: boolean) => void;
}) {
  const { t } = useTranslation();
  return (
    <BottomSheet open={open} onClose={onClose}>
      <SheetHeader
        title={t('notifications.email.sheetTitle')}
        onClose={onClose}
        closeLabel={t('notifications.close')}
      />
      <View className="w-full gap-3 px-4 pb-6">
        <Text size="sm" className="text-muted-foreground">
          {t('notifications.email.sheetDesc')}
        </Text>
        <ListGroup>
          <SwitchRow
            title={t('notifications.email.allow')}
            value={granted}
            disabled={disabled}
            onValueChange={onToggle}
          />
        </ListGroup>
      </View>
    </BottomSheet>
  );
}
