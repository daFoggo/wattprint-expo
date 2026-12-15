import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { ListRow } from '@/components/shared/list-group';
import { RadioRow } from '@/components/shared/radio-row';
import { SheetHeader } from '@/components/shared/sheet-header';
import { BottomSheet } from '@/components/shared/bottom-sheet';
import { Divider } from '@/components/ui/divider';
import { TrashIcon } from '@/components/ui/icon';
import { useHomeErrorText } from '@/features/household/hooks/use-home-error';
import {
  useRemoveMember,
  useSetMemberDetail,
} from '@/features/household/hooks/use-household-actions';
import type { Member } from '@/features/household/schemas';
import { showSnackbar } from '@/stores/snackbar-store';

export function MemberActions({
  homeId,
  selectedMember,
  onClose,
  onError,
}: {
  homeId: string;
  selectedMember: Member | null;
  onClose: () => void;
  onError: (message: string | null) => void;
}) {
  const { t } = useTranslation();
  const homeErrorText = useHomeErrorText();
  const [downgradeTarget, setDowngradeTarget] = useState<Member | null>(null);
  const [removeTarget, setRemoveTarget] = useState<Member | null>(null);
  const setMemberDetail = useSetMemberDetail(homeId);
  const removeMember = useRemoveMember(homeId);
  const handleChangeDetail = async (member: Member, detail: 'hourly' | 'daily') => {
    if (member.detail === detail) {
      onClose();
      return;
    }
    onError(null);
    try {
      await setMemberDetail.mutateAsync({ userId: member.id, detail });
      onClose();
      setDowngradeTarget(null);
      showSnackbar(t('home.memberSheet.updated'));
    } catch (error) {
      onClose();
      setDowngradeTarget(null);
      onError(homeErrorText(error));
    }
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    onError(null);
    try {
      await removeMember.mutateAsync(removeTarget.id);
      setRemoveTarget(null);
      showSnackbar(t('home.memberSheet.removed'));
    } catch (error) {
      setRemoveTarget(null);
      onError(homeErrorText(error));
    }
  };
  return (
    <>
      <BottomSheet open={selectedMember !== null} onClose={onClose}>
        {selectedMember ? (
          <>
            <SheetHeader
              title={t('home.memberSheet.title', {
                name: selectedMember.name || t('home.unnamed'),
              })}
              onClose={onClose}
              closeLabel={t('home.close')}
            />
            <View className="w-full pb-6">
              <RadioRow
                title={t('home.memberSheet.hourly')}
                subtitle={t('home.memberSheet.hourlyDesc')}
                selected={selectedMember.detail === 'hourly'}
                onPress={() => void handleChangeDetail(selectedMember, 'hourly')}
              />
              <Divider />
              <RadioRow
                title={t('home.memberSheet.daily')}
                subtitle={t('home.memberSheet.dailyDesc')}
                selected={selectedMember.detail === 'daily'}
                onPress={() => {
                  if (selectedMember.detail === 'hourly') setDowngradeTarget(selectedMember);
                  onClose();
                }}
              />
              <Divider />
              <ListRow
                icon={TrashIcon}
                tone="danger"
                title={t('home.memberSheet.remove')}
                trailing="none"
                onPress={() => {
                  const target = selectedMember;
                  onClose();
                  setRemoveTarget(target);
                }}
              />
            </View>
          </>
        ) : null}
      </BottomSheet>

      <ConfirmDialog
        open={downgradeTarget !== null}
        title={t('home.downgradeDialog.title')}
        body={t('home.downgradeDialog.body')}
        confirmLabel={t('home.downgradeDialog.confirm')}
        cancelLabel={t('home.cancel')}
        tone="danger"
        busy={setMemberDetail.isPending}
        onConfirm={() => {
          if (downgradeTarget) void handleChangeDetail(downgradeTarget, 'daily');
        }}
        onCancel={() => setDowngradeTarget(null)}
      />

      <ConfirmDialog
        open={removeTarget !== null}
        title={t('home.removeDialog.title', { name: removeTarget?.name || t('home.unnamed') })}
        body={t('home.removeDialog.body')}
        confirmLabel={t('home.removeDialog.confirm')}
        cancelLabel={t('home.cancel')}
        tone="danger"
        busy={removeMember.isPending}
        onConfirm={() => void handleConfirmRemove()}
        onCancel={() => setRemoveTarget(null)}
      />
    </>
  );
}
