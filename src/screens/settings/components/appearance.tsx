import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ChoiceGroup, ChoiceItem } from '@/components/shared/choice';
import { SheetHeader } from '@/components/shared/sheet-header';
import { BottomSheet } from '@/components/shared/bottom-sheet';
import { Icon, MoonIcon, SettingsIcon, SunIcon } from '@/components/ui/icon';
import { usePreferencesStore, type ThemePreference } from '@/stores/preferences-store';

export type AppearanceSheetProps = {
  open: boolean;
  onClose: () => void;
};

const OPTIONS: { value: ThemePreference; icon: typeof MoonIcon }[] = [
  { value: 'system', icon: SettingsIcon },
  { value: 'light', icon: SunIcon },
  { value: 'dark', icon: MoonIcon },
];

export function AppearanceSheet({ open, onClose }: AppearanceSheetProps) {
  const { t } = useTranslation();
  const theme = usePreferencesStore((s) => s.theme);
  const setTheme = usePreferencesStore((s) => s.setTheme);

  const handleSelect = (next: ThemePreference) => {
    setTheme(next);
    onClose();
  };

  return (
    <BottomSheet open={open} onClose={onClose}>
      <View className="w-full pb-4">
        <SheetHeader
          title={t('settings.appearance')}
          closeLabel={t('settings.close')}
          onClose={onClose}
        />
        <View className="px-4 pt-2">
          <ChoiceGroup
            value={theme}
            onChange={handleSelect}
            accessibilityLabel={t('settings.appearance')}
          >
            {OPTIONS.map(({ value, icon }) => (
              <ChoiceItem
                key={value}
                value={value}
                label={t(`settings.theme.${value}`)}
                icon={
                  <Icon
                    as={icon}
                    size="xl"
                    className={theme === value ? 'text-primary-strong' : 'text-muted-foreground'}
                  />
                }
              />
            ))}
          </ChoiceGroup>
        </View>
      </View>
    </BottomSheet>
  );
}
