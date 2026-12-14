import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ChoiceGroup, ChoiceItem } from '@/components/shared/choice';
import { SheetHeader } from '@/components/shared/sheet-header';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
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
    <Actionsheet isOpen={open} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <View className="w-full pb-4">
          <SheetHeader
            title={t('settings.appearance')}
            closeLabel={t('settings.close')}
            onClose={onClose}
          />
          <View className="px-4 pt-2">
            <ChoiceGroup accessibilityLabel={t('settings.appearance')}>
              {OPTIONS.map(({ value, icon }) => (
                <ChoiceItem
                  key={value}
                  label={t(`settings.theme.${value}`)}
                  selected={theme === value}
                  icon={
                    <Icon
                      as={icon}
                      size="xl"
                      className={theme === value ? 'text-primary-strong' : 'text-muted-foreground'}
                    />
                  }
                  onPress={() => handleSelect(value)}
                />
              ))}
            </ChoiceGroup>
          </View>
        </View>
      </ActionsheetContent>
    </Actionsheet>
  );
}
