import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { SheetHeader } from '@/components/sheet-header';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useCancelWatch } from '@/features/alerts/hooks/use-alert-mutations';
import { cancelError } from '@/features/alerts/presentation';
import { formatFigure, type Watch } from '@/features/alerts/schemas';
import { formatVnDayLabel } from '@/lib/format';
import { showSnackbar } from '@/stores/snackbar-store';

export function WatchDetailsSheet({
  watch,
  homeId,
  daily,
  canWrite,
  onClose,
}: {
  watch: Watch;
  homeId: string;
  daily: boolean;
  canWrite: boolean;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const [confirm, setConfirm] = useState(false);
  const cancel = useCancelWatch(homeId);
  const date = (ms: number) =>
    formatVnDayLabel(
      ms,
      locale,
      daily ? { dateStyle: 'medium' } : { dateStyle: 'medium', timeStyle: 'short' },
    );
  const stop = () =>
    cancel.mutate(watch.id, {
      onSuccess: () => {
        onClose();
        showSnackbar(t('alerts.watch.cancelled'));
      },
      onError: (error) => {
        setConfirm(false);
        showSnackbar(cancelError(error, t));
      },
    });
  return (
    <>
      <Actionsheet isOpen={!confirm} onClose={onClose}>
        <ActionsheetBackdrop />
        <ActionsheetContent>
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator />
          </ActionsheetDragIndicatorWrapper>
          <SheetHeader title={watch.label} onClose={onClose} closeLabel={t('alerts.close')} />
          <View className="w-full gap-3 px-4 pb-6">
            <Text>
              {watch.lastValue === null
                ? t('alerts.watch.noValue')
                : t('alerts.watch.lastValue', {
                    value: formatFigure(watch.lastValue, watch.unit, locale),
                  })}
            </Text>
            {watch.lastCheckedAt !== null ? (
              <Text>{t('alerts.watch.checked', { at: date(watch.lastCheckedAt) })}</Text>
            ) : null}
            {watch.firedAt !== null ? (
              <Text>{t('alerts.watch.lastFired', { at: date(watch.firedAt) })}</Text>
            ) : null}
            {/* ends_at is the midnight after the last watched day. */}
            <Text>{t('alerts.watch.ends', { at: date(watch.endsAt - 1) })}</Text>
            {canWrite ? (
              <Button variant="destructive" onPress={() => setConfirm(true)}>
                <ButtonText>{t('alerts.watch.stop')}</ButtonText>
              </Button>
            ) : null}
          </View>
        </ActionsheetContent>
      </Actionsheet>
      <ConfirmDialog
        open={confirm}
        tone="danger"
        busy={cancel.isPending}
        title={t('alerts.watch.stop')}
        body={watch.label}
        confirmLabel={t('alerts.watch.cancel')}
        cancelLabel={t('alerts.watch.keep')}
        onCancel={() => setConfirm(false)}
        onConfirm={stop}
      />
    </>
  );
}
