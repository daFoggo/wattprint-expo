import { createContext, use, useMemo, type ComponentRef, type ReactNode, type Ref } from 'react';
import { View } from 'react-native';

import { RoundIconButton } from '@/components/shared/round-icon-button';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
  ActionsheetScrollView,
} from '@/components/ui/actionsheet';
import { Button, ButtonSpinner } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import { CheckIcon, ChevronLeftIcon, CloseIcon, Icon } from '@/components/ui/icon';

type BottomSheetContextValue = {
  onClose: () => void;
};

const BottomSheetContext = createContext<BottomSheetContextValue | null>(null);

function useBottomSheetContext(): BottomSheetContextValue {
  const ctx = use(BottomSheetContext);
  if (!ctx) {
    throw new Error('BottomSheet compound parts must be rendered inside <BottomSheet>');
  }
  return ctx;
}

export type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  handle?: 'hidden' | 'visible';
  accessibilityLabel?: string;
  contentClassName?: string;
  children?: ReactNode;
};

export function BottomSheet({
  open,
  onClose,
  handle = 'visible',
  accessibilityLabel,
  contentClassName,
  children,
}: BottomSheetProps) {
  const value = useMemo(() => ({ onClose }), [onClose]);

  return (
    <Actionsheet isOpen={open} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent accessibilityLabel={accessibilityLabel} className={contentClassName}>
        {handle === 'visible' ? (
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator />
          </ActionsheetDragIndicatorWrapper>
        ) : null}
        <BottomSheetContext value={value}>{children}</BottomSheetContext>
      </ActionsheetContent>
    </Actionsheet>
  );
}

export type BottomSheetHeaderProps = {
  title: string;
  closeLabel: string;
  /** Overrides BottomSheet's onClose when navigating back a step instead of dismissing. */
  onClose?: () => void;
  leadingIcon?: 'close' | 'back';
  trailing?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
};

export function BottomSheetHeader({
  title,
  closeLabel,
  onClose,
  leadingIcon = 'close',
  trailing,
  ref,
}: BottomSheetHeaderProps) {
  const ctx = useBottomSheetContext();
  const handleClose = onClose ?? ctx.onClose;

  return (
    <View ref={ref} className="w-full flex-row items-center gap-2 px-3 pb-2">
      <RoundIconButton accessibilityLabel={closeLabel} onPress={handleClose}>
        <View className="bg-muted h-10 w-10 items-center justify-center rounded-full">
          <Icon as={leadingIcon === 'back' ? ChevronLeftIcon : CloseIcon} size="lg" />
        </View>
      </RoundIconButton>
      <Heading size="md" accessibilityRole="header" className="flex-1 text-center font-semibold">
        {title}
      </Heading>
      {trailing ?? <View testID="sheet-header-spacer" className="h-10 w-10" />}
    </View>
  );
}

export type BottomSheetConfirmActionProps = {
  onPress: () => void;
  label: string;
  busy?: boolean;
};

export function BottomSheetConfirmAction({
  onPress,
  label,
  busy = false,
}: BottomSheetConfirmActionProps) {
  if (busy) {
    return (
      <Button
        className="h-10 w-10 rounded-full px-0"
        isDisabled
        accessibilityLabel={label}
        accessibilityState={{ busy: true, disabled: true }}
      >
        <ButtonSpinner />
      </Button>
    );
  }
  return (
    <RoundIconButton accessibilityLabel={label} onPress={onPress}>
      <View className="bg-primary-strong h-10 w-10 items-center justify-center rounded-full">
        <Icon as={CheckIcon} size="lg" className="text-primary-foreground" />
      </View>
    </RoundIconButton>
  );
}

export type BottomSheetBodyProps = {
  className?: string;
  children?: ReactNode;
};

export function BottomSheetBody({ className, children }: BottomSheetBodyProps) {
  return <View className={className ?? 'w-full gap-4 px-4 pb-6'}>{children}</View>;
}

export type BottomSheetScrollBodyProps = {
  className?: string;
  contentClassName?: string;
  children?: ReactNode;
};

export function BottomSheetScrollBody({
  className,
  contentClassName,
  children,
}: BottomSheetScrollBodyProps) {
  return (
    <ActionsheetScrollView
      className={className ?? 'w-full'}
      contentContainerClassName={contentClassName ?? 'gap-4 px-4 pb-6'}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ActionsheetScrollView>
  );
}
