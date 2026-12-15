import { useTranslation } from 'react-i18next';

import { accountActionStatus } from '@/features/auth/account-action-status';
import { useReauthenticate } from '@/features/auth/hooks/use-reauthenticate';
import { StepUpSheet, type StepUpSheetProps } from '@/features/profile/components/step-up-sheet';
import { showSnackbar } from '@/stores/snackbar-store';

export function AccountStepUpSheet({ open, ...props }: StepUpSheetProps) {
  if (!open) return null;
  return <BrowserStepUpSheet {...props} />;
}

function BrowserStepUpSheet(props: Omit<StepUpSheetProps, 'open'>) {
  const { t } = useTranslation();
  const reauth = useReauthenticate();

  const handleReauthenticate = async () => {
    try {
      const status = await reauth.mutateAsync();
      if (status === 'success') return true;
      showSnackbar(t(accountActionStatus[status]));
    } catch {
      showSnackbar(t('account.actionStatus.error'));
    }
    return false;
  };

  return (
    <StepUpSheet
      {...props}
      onReauthenticate={handleReauthenticate}
      reauthPending={reauth.isPending}
    />
  );
}
