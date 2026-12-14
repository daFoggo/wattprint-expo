import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import {
  Modal,
  ModalBackdrop,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
} from '@/components/ui/modal';
import { Text } from '@/components/ui/text';

export type ConfirmDialogProps = {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  tone?: 'default' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
};

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel,
  tone = 'default',
  onConfirm,
  onCancel,
  busy = false,
}: ConfirmDialogProps) {
  const handleClose = () => {
    if (!busy) onCancel();
  };

  return (
    <Modal isOpen={open} onClose={handleClose} size="md">
      <ModalBackdrop />
      <ModalContent>
        <ModalHeader>
          <Heading size="lg" accessibilityRole="header">
            {title}
          </Heading>
        </ModalHeader>
        <ModalBody>
          <Text size="md" className="text-muted-foreground">
            {body}
          </Text>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" isDisabled={busy} onPress={onCancel}>
            <ButtonText>{cancelLabel}</ButtonText>
          </Button>
          <Button
            variant={tone === 'danger' ? 'destructive' : 'default'}
            isDisabled={busy}
            accessibilityLabel={confirmLabel}
            onPress={onConfirm}
          >
            {busy ? <ButtonSpinner /> : null}
            <ButtonText>{confirmLabel}</ButtonText>
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
