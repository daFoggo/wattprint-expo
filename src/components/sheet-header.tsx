import type { ComponentRef, Ref } from 'react';
import { View } from 'react-native';

import { RoundIconButton } from '@/components/round-icon-button';
import { Heading } from '@/components/ui/heading';
import { CheckIcon, CloseIcon, Icon } from '@/components/ui/icon';

export type SheetHeaderProps = {
  title: string;
  onClose: () => void;
  closeLabel: string;
  onConfirm?: () => void;
  confirmLabel?: string;
  ref?: Ref<ComponentRef<typeof View>>;
};

export function SheetHeader({
  title,
  onClose,
  closeLabel,
  onConfirm,
  confirmLabel,
  ref,
}: SheetHeaderProps) {
  return (
    <View ref={ref} className="flex-row items-center gap-2 px-3 pb-2">
      <RoundIconButton accessibilityLabel={closeLabel} onPress={onClose}>
        <View className="bg-muted h-10 w-10 items-center justify-center rounded-full">
          <Icon as={CloseIcon} size="lg" />
        </View>
      </RoundIconButton>
      <Heading size="md" accessibilityRole="header" className="flex-1 text-center font-semibold">
        {title}
      </Heading>
      {onConfirm ? (
        <RoundIconButton accessibilityLabel={confirmLabel ?? ''} onPress={onConfirm}>
          <View className="bg-primary-strong h-10 w-10 items-center justify-center rounded-full">
            <Icon as={CheckIcon} size="lg" className="text-primary-foreground" />
          </View>
        </RoundIconButton>
      ) : (
        <View testID="sheet-header-spacer" className="h-10 w-10" />
      )}
    </View>
  );
}
