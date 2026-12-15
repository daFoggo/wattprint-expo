import { type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet, BottomSheetHeader } from '@/components/shared/bottom-sheet';
import { ActionsheetScrollView } from '@/components/ui/actionsheet';

export function WappiSheetFrame({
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
    <BottomSheet open onClose={close}>
      <BottomSheetHeader title={title} onClose={close} closeLabel={t('wappi.close')} />
      {children}
    </BottomSheet>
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
    <WappiSheetFrame title={title} close={close}>
      <ActionsheetScrollView keyboardShouldPersistTaps="handled">
        <View className="w-full gap-3 px-4 pb-6">{children}</View>
      </ActionsheetScrollView>
    </WappiSheetFrame>
  );
}
