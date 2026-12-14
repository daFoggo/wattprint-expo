import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SheetHeader } from '@/components/shared/sheet-header';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';

export type AboutSheetProps = {
  open: boolean;
  onClose: () => void;
};

export function AboutSheet({ open, onClose }: AboutSheetProps) {
  const { t } = useTranslation();
  const version = Constants.expoConfig?.version ?? '0.0.0';

  return (
    <Actionsheet isOpen={open} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <View className="w-full pb-6">
          <SheetHeader
            title={t('settings.about')}
            closeLabel={t('settings.close')}
            onClose={onClose}
          />
          <View className="items-center gap-2 px-6 pt-3">
            <Heading size="lg">WattPrint</Heading>
            <Text size="sm" className="text-muted-foreground text-center">
              {t('settings.aboutSheet.description')}
            </Text>
            <Text size="sm" className="text-muted-foreground tabular-nums">
              {t('settings.aboutSheet.version', { version })}
            </Text>
          </View>
        </View>
      </ActionsheetContent>
    </Actionsheet>
  );
}
