import { useTranslation } from 'react-i18next';

import { Button, ButtonIcon, ButtonText } from '@/components/ui/button';
import { GlobeIcon } from '@/components/ui/icon';
import { LANGUAGE_LABELS } from '@/i18n';
import { usePreferencesStore } from '@/stores/preferences-store';

export function LanguageToggle() {
  const { i18n } = useTranslation();
  const setLanguage = usePreferencesStore((s) => s.setLanguage);
  const otherLanguage =
    i18n.language === 'en'
      ? { value: 'vi' as const, label: LANGUAGE_LABELS.vi }
      : { value: 'en' as const, label: LANGUAGE_LABELS.en };
  return (
    <Button
      variant="ghost"
      size="sm"
      className="self-end"
      accessibilityLabel={otherLanguage.label}
      onPress={() => setLanguage(otherLanguage.value)}
    >
      <ButtonIcon as={GlobeIcon} />
      <ButtonText>{otherLanguage.label}</ButtonText>
    </Button>
  );
}
