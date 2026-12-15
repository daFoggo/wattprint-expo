import { onlineManager, matchQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { alertsKeys } from '@/features/alerts/queries';
import { billingKeys } from '@/features/billing/queries';
import { devicesKeys } from '@/features/devices/queries';
import { energyKeys } from '@/features/energy/queries';
import { planKeys } from '@/features/plan/queries';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { FormField } from '@/components/shared/form-field';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { SegmentedControl } from '@/components/shared/segmented-control';
import { SheetHeader } from '@/components/shared/sheet-header';
import { BottomSheet } from '@/components/shared/bottom-sheet';
import { Button, ButtonText } from '@/components/ui/button';
import { ClockIcon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { useEraseHistory } from '@/features/privacy/hooks/use-privacy-actions';
import { privacyErrorKey } from '@/features/privacy/privacy-error';
import { showSnackbar } from '@/stores/snackbar-store';
import { formatVnDayLabel } from '@/lib/format';
import { isValidCutoffDate } from '@/features/privacy/cutoff-date';

type EraseScope = 'before' | 'all';

export function EraseHistoryFlow({
  homeId,
  canErase,
  showRestricted,
  online,
}: {
  homeId: string | undefined;
  canErase: boolean;
  showRestricted: boolean;
  online: boolean;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const client = useQueryClient();
  const eraseHistory = useEraseHistory((homeId) => {
    // Reset active queries so erased readings cannot display while the replacements load.
    const keys = [
      energyKeys.home(homeId),
      planKeys.home(homeId),
      alertsKeys.inbox(homeId),
      billingKeys.all,
      devicesKeys.all,
    ];
    return client.resetQueries({
      predicate: (query) => keys.some((queryKey) => matchQuery({ queryKey }, query)),
    });
  });
  const [eraseSheetOpen, setEraseSheetOpen] = useState(false);
  const [eraseScope, setEraseScope] = useState<EraseScope>('before');
  const [cutoffDate, setCutoffDate] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const handleContinueEraseHistory = () => {
    if (eraseScope === 'before' && !isValidCutoffDate(cutoffDate.trim())) {
      setDateError(t('privacy.eraseHistory.dateInvalid'));
      return;
    }
    setDateError(null);
    setEraseSheetOpen(false);
    setConfirmOpen(true);
  };

  const handleConfirmErase = async () => {
    const before = eraseScope === 'before' ? cutoffDate.trim() : undefined;
    if (!canErase || !homeId) return;
    // Read at the tap: the rendered flag can lag a connection that just dropped.
    if (!onlineManager.isOnline()) {
      setConfirmOpen(false);
      showSnackbar(t('errors.network'));
      return;
    }
    try {
      await eraseHistory.mutateAsync({ before, homeId });
      setConfirmOpen(false);
      setCutoffDate('');
      showSnackbar(t('privacy.eraseHistory.done'));
    } catch (error) {
      setConfirmOpen(false);
      showSnackbar(t(privacyErrorKey(error)));
    }
  };
  return (
    <>
      {canErase ? (
        <ListGroup>
          <ListRow
            icon={ClockIcon}
            tone="danger"
            size="tall"
            title={t('privacy.eraseHistory.title')}
            subtitle={t('privacy.eraseHistory.subtitle')}
            trailing="none"
            disabled={!online}
            onPress={() => {
              setDateError(null);
              setEraseSheetOpen(true);
            }}
          />
        </ListGroup>
      ) : showRestricted ? (
        <ListGroup>
          <ListRow
            icon={ClockIcon}
            title={t('privacy.eraseHistory.title')}
            subtitle={t('privacy.eraseHistory.cannot')}
            size="tall"
            trailing="none"
          />
        </ListGroup>
      ) : null}
      <BottomSheet open={eraseSheetOpen} onClose={() => setEraseSheetOpen(false)}>
        <SheetHeader
          title={t('privacy.eraseHistory.sheetTitle')}
          onClose={() => setEraseSheetOpen(false)}
          closeLabel={t('privacy.close')}
        />
        <View className="w-full gap-4 px-4 pb-6">
          <SegmentedControl
            value={eraseScope}
            options={[
              { value: 'before', label: t('privacy.eraseHistory.before') },
              { value: 'all', label: t('privacy.eraseHistory.all') },
            ]}
            onChange={(next) => {
              setEraseScope(next);
              setDateError(null);
            }}
          />
          {eraseScope === 'before' ? (
            <FormField hint={t('privacy.eraseHistory.dateHint')} error={dateError ?? undefined}>
              <Input isInvalid={dateError !== null}>
                <InputField
                  value={cutoffDate}
                  onChangeText={(value) => {
                    setCutoffDate(value);
                    setDateError(null);
                  }}
                  placeholder={t('privacy.eraseHistory.datePlaceholder')}
                  aria-label={t('privacy.eraseHistory.datePlaceholder')}
                  accessibilityLabel={t('privacy.eraseHistory.datePlaceholder')}
                />
              </Input>
            </FormField>
          ) : null}
          <Button variant="destructive" onPress={handleContinueEraseHistory}>
            <ButtonText>{t('privacy.eraseHistory.continue')}</ButtonText>
          </Button>
        </View>
      </BottomSheet>

      <ConfirmDialog
        open={confirmOpen}
        title={t('privacy.eraseHistory.dialogTitle')}
        body={
          eraseScope === 'before'
            ? t('privacy.eraseHistory.dialogBodyBefore', {
                date: isValidCutoffDate(cutoffDate.trim())
                  ? formatVnDayLabel(cutoffDate.trim(), locale, { dateStyle: 'medium' })
                  : cutoffDate.trim(),
              })
            : t('privacy.eraseHistory.dialogBodyAll')
        }
        confirmLabel={t('privacy.eraseHistory.confirm')}
        cancelLabel={t('privacy.cancel')}
        tone="danger"
        busy={eraseHistory.isPending}
        onConfirm={() => void handleConfirmErase()}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
