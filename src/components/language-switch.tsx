import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button, ButtonText } from '@/components/ui/button';
import { SUPPORTED_LANGUAGES } from '@/i18n';
import { usePreferencesStore } from '@/stores/preferences-store';

// Each language is named in itself, so these labels are the same in both locale files.
export function LanguageSwitch() {
  const { t, i18n } = useTranslation();
  const setLanguage = usePreferencesStore((s) => s.setLanguage);

  return (
    <View
      className="flex-row flex-wrap gap-2"
      role="radiogroup"
      accessibilityLabel={t('settings.language')}
    >
      {SUPPORTED_LANGUAGES.map((item) => (
        <Button
          key={item}
          variant={i18n.language === item ? 'default' : 'outline'}
          size="lg"
          role="radio"
          accessibilityState={{ checked: i18n.language === item }}
          onPress={() => setLanguage(item)}
        >
          <ButtonText>{t(`languages.${item}`)}</ButtonText>
        </Button>
      ))}
    </View>
  );
}
