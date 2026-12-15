import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ChoiceGroup, ChoiceItem } from '@/components/shared/choice';
import { SheetHeader } from '@/components/shared/sheet-header';
import { BottomSheet } from '@/components/shared/bottom-sheet';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '@/i18n';

export function AccountLanguageSheet({
  open,
  onClose,
  value,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  value: SupportedLanguage;
  onChange: (language: SupportedLanguage) => void;
}) {
  const { t } = useTranslation();
  return (
    <BottomSheet open={open} onClose={onClose}>
      <View className="w-full pb-4">
        <SheetHeader
          title={t('account.language')}
          closeLabel={t('settings.close')}
          onClose={onClose}
        />
        <View className="px-4 pt-2">
          <ChoiceGroup value={value} onChange={onChange} accessibilityLabel={t('account.language')}>
            {SUPPORTED_LANGUAGES.map((code) => (
              <ChoiceItem key={code} value={code} label={t(`languages.${code}`)} />
            ))}
          </ChoiceGroup>
        </View>
      </View>
    </BottomSheet>
  );
}
