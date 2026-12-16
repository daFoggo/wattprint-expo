import { onlineManager, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { accountActionStatus } from '@/features/auth/account-action-status';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { DetailScreen } from '@/components/layout/detail-screen';
import { useAccountAction } from '@/features/profile/hooks/use-account-action';
import { accountQuery } from '@/features/profile/queries';
import {
  useDeleteAccount,
  useDisableTotp,
  useUnlinkGoogle,
} from '@/features/profile/hooks/use-account-mutations';
import { useMyPicture } from '@/features/profile/hooks/use-my-picture';
import { useCurrentAccount } from '@/features/profile/hooks/use-current-account';
import type { StepUpPurpose } from '@/features/profile/schemas';
import {
  deleteAccountErrorKey,
  isOfflineDeleteError,
  formatAccountError,
  isStepUpRequired,
} from '@/features/profile/errors';
import { type SupportedLanguage } from '@/i18n';
import { useLocale } from '@/i18n/use-locale';
import type { AccountAction } from '@/lib/auth/service';
import { errorMessage } from '@/lib/errors';
import { usePreferencesStore } from '@/stores/preferences-store';
import { showSnackbar } from '@/stores/snackbar-store';
import { EmailSheet } from '@/features/profile/components/email-sheet';
import { NameSheet } from '@/features/profile/components/name-sheet';
import { PasswordSheet } from '@/features/profile/components/password-sheet';

import { AccountStepUpSheet } from './components/account-step-up-sheet';
import { AccountDetails } from './components/account-details';
import { AccountLanguageSheet } from './components/account-language-sheet';

export function AccountScreen() {
  const picture = useMyPicture();
  const { t } = useTranslation();
  const locale = useLocale();
  const [editor, setEditor] = useState<'name' | 'email' | 'password' | 'language' | null>(null);
  // The action stays set while the dialog fades out, so its copy does not flip to the other action.
  const [confirmAction, setConfirmAction] = useState<'totp_off' | 'unlink_google' | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [stepUpPurpose, setStepUpPurpose] = useState<StepUpPurpose | null>(null);
  const [deleteStepUpToken, setDeleteStepUpToken] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteOfflineError, setDeleteOfflineError] = useState<string | null>(null);
  const [deleteHasMembers, setDeleteHasMembers] = useState(false);
  const [sessionsWarning, setSessionsWarning] = useState(false);

  const storedLanguage = usePreferencesStore((s) => s.language);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);

  const { me, guest } = useCurrentAccount();
  const account = useQuery({ ...accountQuery(), enabled: !guest && Boolean(me.data) });

  const accountAction = useAccountAction();
  const unlinkGoogle = useUnlinkGoogle();
  const disableTotp = useDisableTotp();
  const deleteAccount = useDeleteAccount();

  const currentLanguage: SupportedLanguage = storedLanguage ?? locale;

  const handleAccountAction = async (action: AccountAction) => {
    try {
      const status = await accountAction.mutateAsync(action);
      if (status !== 'cancelled') showSnackbar(t(accountActionStatus[status]));
    } catch {
      showSnackbar(t('account.actionStatus.error'));
    }
  };

  const runUnlinkGoogle = async (token?: string) => {
    try {
      await unlinkGoogle.mutateAsync(token);
      showSnackbar(t('account.google.unlinked'));
    } catch (error) {
      if (isStepUpRequired(error)) {
        setStepUpPurpose('unlink_google');
        return;
      }
      showSnackbar(formatAccountError(error, t));
    }
  };

  const runDisableTotp = async (token?: string) => {
    try {
      await disableTotp.mutateAsync(token);
      showSnackbar(t('account.twoFactorDisabled'));
    } catch (error) {
      if (isStepUpRequired(error)) {
        setStepUpPurpose('totp_off');
        return;
      }
      showSnackbar(formatAccountError(error, t));
    }
  };

  const handleStepUpVerified = (token: string | null) => {
    const purpose = stepUpPurpose;
    setStepUpPurpose(null);
    if (purpose === 'unlink_google') {
      void runUnlinkGoogle(token ?? undefined);
    } else if (purpose === 'totp_off') {
      void runDisableTotp(token ?? undefined);
    } else if (purpose === 'delete') {
      setDeleteStepUpToken(token);
      setDeleteOpen(true);
    }
  };

  const handleSelectLanguage = (next: SupportedLanguage) => {
    setLanguage(next);
    setEditor(null);
  };

  const handlePressDelete = () => {
    setDeleteOfflineError(null);
    setDeleteHasMembers(false);
    if (!onlineManager.isOnline()) {
      setDeleteOfflineError(t('account.delete.offline'));
      return;
    }
    setDeleteStepUpToken(null);
    setStepUpPurpose('delete');
  };

  const handleConfirmDelete = async () => {
    if (!onlineManager.isOnline()) {
      setDeleteOpen(false);
      setDeleteOfflineError(t('account.delete.offline'));
      return;
    }
    try {
      await deleteAccount.mutateAsync(deleteStepUpToken ?? undefined);
      setDeleteOpen(false);
    } catch (error) {
      setDeleteOpen(false);
      if (isStepUpRequired(error)) {
        setDeleteStepUpToken(null);
        setStepUpPurpose('delete');
        return;
      }
      if (isOfflineDeleteError(error)) {
        setDeleteOfflineError(t('account.delete.offline'));
        return;
      }
      const key = deleteAccountErrorKey(error);
      if (key === 'account.delete.errors.homeHasMembers') {
        setDeleteHasMembers(true);
        return;
      }
      showSnackbar(key ? t(key) : errorMessage(error, t));
    }
  };

  const handleSecurityAction = (action: 'toggle-totp' | 'toggle-google') => {
    if (action === 'toggle-totp' ? totpEnabled : googleLinked) {
      setConfirmAction(action === 'toggle-totp' ? 'totp_off' : 'unlink_google');
      setConfirmOpen(true);
      return;
    }
    void handleAccountAction(action === 'toggle-totp' ? 'CONFIGURE_TOTP' : 'idp_link:google');
  };

  const handleConfirmSecurityAction = () => {
    const action = confirmAction;
    setConfirmOpen(false);
    if (action === 'totp_off') {
      void runDisableTotp();
    } else if (action === 'unlink_google') {
      void runUnlinkGoogle();
    }
  };

  const hasPassword = account.data?.hasPassword ?? true;
  const totpEnabled = account.data?.totpEnabled ?? false;
  const googleLinked = account.data?.googleLinked ?? false;
  const email = account.data?.email ?? me.data?.email ?? '';
  const fullName = (account.data?.fullName ?? me.data?.fullName)?.trim() || null;

  return (
    <DetailScreen
      title={t('account.title')}
      backLabel={t('settings.back')}
      onBack={() => router.back()}
    >
      <AccountDetails
        me={me}
        account={account}
        summary={{ hasPassword, totpEnabled, googleLinked, email, fullName }}
        guest={guest}
        picture={picture}
        busy={accountAction.isPending || unlinkGoogle.isPending || disableTotp.isPending}
        currentLanguage={currentLanguage}
        sessionsWarning={sessionsWarning}
        deleteHasMembers={deleteHasMembers}
        deleteOfflineError={deleteOfflineError}
        onEdit={setEditor}
        onDelete={handlePressDelete}
        onSecurityAction={handleSecurityAction}
      />

      <NameSheet
        open={editor === 'name'}
        initialName={fullName ?? ''}
        onClose={() => setEditor(null)}
      />

      <EmailSheet
        open={editor === 'email'}
        currentEmail={email}
        stepUpMethod={totpEnabled ? 'browser' : 'code'}
        StepUp={AccountStepUpSheet}
        onSaved={(revoked) => setSessionsWarning(!revoked)}
        onClose={() => setEditor(null)}
      />

      <PasswordSheet
        open={editor === 'password'}
        mode={hasPassword ? 'change' : 'set'}
        stepUpMethod={totpEnabled ? 'browser' : 'code'}
        StepUp={AccountStepUpSheet}
        onSaved={(revoked) => setSessionsWarning(!revoked)}
        onClose={() => setEditor(null)}
      />

      {stepUpPurpose ? (
        <AccountStepUpSheet
          purpose={stepUpPurpose}
          method={totpEnabled ? 'browser' : 'code'}
          open
          onClose={() => setStepUpPurpose(null)}
          onVerified={handleStepUpVerified}
        />
      ) : null}

      <AccountLanguageSheet
        open={editor === 'language'}
        value={currentLanguage}
        onClose={() => setEditor(null)}
        onChange={handleSelectLanguage}
      />

      <ConfirmDialog
        open={confirmOpen}
        title={
          confirmAction === 'totp_off'
            ? t('account.twoFactorOff.dialogTitle')
            : t('account.google.unlinkDialog.title')
        }
        body={
          confirmAction === 'totp_off'
            ? t('account.twoFactorOff.dialogBody')
            : t('account.google.unlinkDialog.body')
        }
        confirmLabel={
          confirmAction === 'totp_off'
            ? t('account.twoFactorOff.confirm')
            : t('account.google.unlinkDialog.confirm')
        }
        cancelLabel={
          confirmAction === 'totp_off'
            ? t('account.twoFactorOff.cancel')
            : t('account.google.unlinkDialog.cancel')
        }
        tone="danger"
        onConfirm={handleConfirmSecurityAction}
        onCancel={() => setConfirmOpen(false)}
      />

      <ConfirmDialog
        open={deleteOpen}
        title={t('account.delete.dialogTitle')}
        body={t('account.delete.dialogBody')}
        confirmLabel={t('account.delete.confirm')}
        cancelLabel={t('account.delete.cancel')}
        tone="danger"
        busy={deleteAccount.isPending}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteOpen(false)}
      />
    </DetailScreen>
  );
}
