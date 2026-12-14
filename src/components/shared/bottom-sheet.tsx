import type { ReactNode } from 'react';
import { View } from 'react-native';

import { SheetHeader } from '@/components/shared/sheet-header';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';

export type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  closeLabel?: string;
  handle?: 'hidden' | 'visible';
  /** Overrides the header close button when it navigates back a step instead of dismissing. */
  onHeaderClose?: () => void;
  onConfirm?: () => void;
  confirmLabel?: string;
  confirmBusy?: boolean;
  trailing?: ReactNode;
  accessibilityLabel?: string;
  contentClassName?: string;
  children?: ReactNode;
};

export function BottomSheet({
  open,
  onClose,
  title,
  handle = 'visible',
  closeLabel,
  onHeaderClose,
  onConfirm,
  confirmLabel,
  confirmBusy,
  trailing,
  accessibilityLabel,
  contentClassName,
  children,
}: BottomSheetProps) {
  return (
    <Actionsheet isOpen={open} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent accessibilityLabel={accessibilityLabel} className={contentClassName}>
        {handle === 'visible' ? (
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator />
          </ActionsheetDragIndicatorWrapper>
        ) : null}
        {title !== undefined && closeLabel !== undefined ? (
          <View className="w-full">
            <SheetHeader
              title={title}
              closeLabel={closeLabel}
              onClose={onHeaderClose ?? onClose}
              onConfirm={onConfirm}
              confirmLabel={confirmLabel}
              busy={confirmBusy}
              trailing={trailing}
            />
          </View>
        ) : null}
        {children}
      </ActionsheetContent>
    </Actionsheet>
  );
}
