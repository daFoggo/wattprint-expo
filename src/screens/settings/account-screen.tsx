import { onlineManager } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { SCREEN } from '@/components/layout/spacing';
import { Avatar } from '@/components/shared/avatar';
import { Banner } from '@/components/shared/banner';
import { ChoiceGroup, ChoiceItem } from '@/components/shared/choice';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { DetailHeader } from '@/components/layout/detail-header';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { SheetHeader } from '@/components/shared/sheet-header';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Card } from '@/components/ui/card';
import { EditIcon, GlobeIcon, LinkIcon, MailIcon, TrashIcon } from '@/components/ui/icon';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { isGuestEmail } from '@/features/auth/guest';
import { useAccountAction } from '@/features/auth/hooks/use-account-action';
import {
  deleteAccountErrorKey,
  isOfflineDeleteError,
} from '@/features/profile/delete-account-error';
import { useAccount } from '@/features/profile/hooks/use-account';
import { useDisableTotp, useUnlinkGoogle } from '@/features/profile/hooks/use-account-mutations';
import { useDeleteAccount } from '@/features/profile/hooks/use-delete-account';
import { useMyPicture } from '@/features/profile/hooks/use-my-picture';
import { useMe } from '@/features/profile/hooks/use-me';
import type { StepUpPurpose } from '@/features/profile/schemas';
import { formatAccountError, isStepUpRequired } from '@/features/profile/step-up-error';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '@/i18n';
import type { AccountAction } from '@/lib/auth/service';
import { errorMessage } from '@/lib/errors';
import { initialsOf } from '@/lib/initials';
import { useAuthStore } from '@/stores/auth-store';
import { usePreferencesStore } from '@/stores/preferences-store';
import { showSnackbar } from '@/stores/snackbar-store';

import { EmailSheet } from '@/screens/settings/components/email-sheet';
import { NameSheet } from '@/screens/settings/components/name-sheet';
import { PasswordSheet } from '@/screens/settings/components/password-sheet';
import { DevicesIcon, KeyIcon, ShieldLockIcon } from '@/screens/settings/components/settings-icons';
import { StepUpSheet } from '@/screens/settings/components/step-up-sheet';

const noop = () => undefined;

/** The avatar, name and email of the profile card. */
function ProfileCardSkeleton() {
  return (
    <Skeleton>
      <Card>
        <View className="flex-row items-center gap-3">
          <Bone className="size-10" />
          <View className="flex-1 gap-1">
            <Bone className="h-7 w-36" />
            <Bone className="h-5 w-48" />
          </View>
        </View>
      </Card>
    </Skeleton>
  );
}

/** The value at the end of a row that waits for the account. */
function ValueSkeleton() {
  return (
    <Skeleton>
      <Bone className="h-5 w-16" />
    </Skeleton>
  );
}

export default function AccountScreen() {
  const picture = useMyPicture();
  const { t, i18n } = useTranslation();
  const [languageOpen, setLanguageOpen] = useState(false);
  const [nameOpen, setNameOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  // The action stays set while the dialog fades out, so its copy does not flip to the other action.
  const [confirmAction, setConfirmAction] = useState<'totp_off' | 'unlink_google' | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [stepUpPurpose, setStepUpPurpose] = useState<StepUpPurpose | null>(null);
  const [deleteStepUpToken, setDeleteStepUpToken] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteOfflineError, setDeleteOfflineError] = useState<string | null>(null);
  const [deleteHasMembers, setDeleteHasMembers] = useState(false);
  const [sessionsWarning, setSessionsWarning] = useState(false);

  const authUser = useAuthStore((s) => s.user);
  const storedLanguage = usePreferencesStore((s) => s.language);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);

  const me = useMe();
  const guest = isGuestEmail(me.data?.email ?? authUser?.email);
  const account = useAccount(!guest && Boolean(me.data));

  const accountAction = useAccountAction();
  const unlinkGoogle = useUnlinkGoogle();
  const disableTotp = useDisableTotp();
  const deleteAccount = useDeleteAccount();

  const currentLanguage: SupportedLanguage =
    storedLanguage ?? (i18n.language === 'vi' ? 'vi' : 'en');

  const handleAccountAction = async (action: AccountAction) => {
    try {
      const status = await accountAction.mutateAsync(action);
      if (status === 'success') {
        showSnackbar(t('account.actionStatus.success'));
      } else if (status === 'mismatch') {
        showSnackbar(t('account.actionStatus.mismatch'));
      } else if (status === 'error') {
        showSnackbar(t('account.actionStatus.error'));
      }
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
    setLanguageOpen(false);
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

  const handleConfirmSecurityAction = () => {
    const action = confirmAction;
    setConfirmOpen(false);
    if (action === 'totp_off') {
      void runDisableTotp();
    } else if (action === 'unlink_google') {
      void runUnlinkGoogle();
    }
  };

  const hasPassword = account.data?.has_password ?? true;
  const totpEnabled = account.data?.totp_enabled ?? false;
  const googleLinked = account.data?.google_linked ?? false;

  const renderBody = () => {
    if (!me.data) {
      if (me.isError) return <ErrorState error={me.error} onRetry={() => void me.refetch()} />;
      if (me.fetchStatus === 'paused') return <OfflineState />;
    }

    const accountReady = !guest && Boolean(account.data);
    const accountPending =
      !guest && !account.data && !account.isError && account.fetchStatus !== 'paused';
    const email = account.data?.email ?? me.data?.email ?? '';
    const fullName = (account.data?.full_name ?? me.data?.full_name)?.trim() || null;
    const displayName = guest ? t('settings.guest.name') : (fullName ?? email);
    const busy = accountAction.isPending || unlinkGoogle.isPending || disableTotp.isPending;
    const actionDisabled = guest || busy;
    const needsAccountDisabled = guest || !accountReady || busy;
    const googleUnlinkDisabled = accountReady && googleLinked && !hasPassword;

    return (
      <ScrollView className="flex-1" contentContainerClassName={SCREEN}>
        {me.isError ? (
          <ErrorState className="flex-none" error={me.error} onRetry={() => void me.refetch()} />
        ) : !guest && account.isError ? (
          <ErrorState
            className="flex-none"
            error={account.error}
            onRetry={() => void account.refetch()}
          />
        ) : !guest && !account.data && account.fetchStatus === 'paused' ? (
          <OfflineState className="flex-none" />
        ) : null}

        {me.data ? (
          <Card>
            <View className="flex-row items-center gap-3">
              <Avatar initials={initialsOf(displayName, 'K')} uri={picture} tone="me" />
              <View className="min-w-0 flex-1 gap-1">
                <Text size="lg" className="text-foreground font-semibold">
                  {displayName}
                </Text>
                {!guest ? (
                  <Text size="sm" className="text-muted-foreground">
                    {email}
                  </Text>
                ) : null}
              </View>
            </View>
          </Card>
        ) : (
          <ProfileCardSkeleton />
        )}

        {guest ? <Banner tone="info">{t('settings.guest.accountHint')}</Banner> : null}

        <ListGroup>
          <ListRow
            icon={EditIcon}
            title={t('account.editName')}
            value={
              !guest && fullName ? (
                <Text size="sm" className="text-muted-foreground">
                  {fullName}
                </Text>
              ) : undefined
            }
            disabled={actionDisabled || !me.data}
            trailing={guest ? 'none' : 'chevron'}
            onPress={guest ? noop : () => setNameOpen(true)}
          />
          <ListRow
            icon={MailIcon}
            title={t('account.email.row')}
            value={
              accountReady ? (
                <Text size="sm" className="text-muted-foreground">
                  {email}
                </Text>
              ) : accountPending ? (
                <ValueSkeleton />
              ) : undefined
            }
            disabled={needsAccountDisabled}
            trailing={needsAccountDisabled ? 'none' : 'chevron'}
            onPress={needsAccountDisabled ? noop : () => setEmailOpen(true)}
          />
          <ListRow
            icon={KeyIcon}
            title={
              accountReady && !hasPassword
                ? t('account.passwordSheet.setRow')
                : t('account.password')
            }
            disabled={needsAccountDisabled}
            trailing={needsAccountDisabled ? 'none' : 'chevron'}
            onPress={needsAccountDisabled ? noop : () => setPasswordOpen(true)}
          />
          <ListRow
            icon={ShieldLockIcon}
            title={t('account.twoFactor')}
            value={
              accountReady ? (
                <Text size="sm" className="text-muted-foreground">
                  {totpEnabled ? t('account.status.on') : t('account.status.off')}
                </Text>
              ) : accountPending ? (
                <ValueSkeleton />
              ) : undefined
            }
            disabled={needsAccountDisabled}
            trailing={needsAccountDisabled ? 'none' : 'chevron'}
            onPress={
              needsAccountDisabled
                ? noop
                : () => {
                    if (totpEnabled) {
                      setConfirmAction('totp_off');
                      setConfirmOpen(true);
                    } else {
                      void handleAccountAction('CONFIGURE_TOTP');
                    }
                  }
            }
          />
          <ListRow
            icon={LinkIcon}
            title={t('account.google.row')}
            subtitle={googleUnlinkDisabled ? t('account.google.needPassword') : undefined}
            value={
              accountReady ? (
                <Text size="sm" className="text-muted-foreground">
                  {googleLinked ? t('account.google.linked') : t('account.google.notLinked')}
                </Text>
              ) : accountPending ? (
                <ValueSkeleton />
              ) : undefined
            }
            disabled={needsAccountDisabled || googleUnlinkDisabled}
            trailing={needsAccountDisabled || googleUnlinkDisabled ? 'none' : 'chevron'}
            onPress={
              needsAccountDisabled || googleUnlinkDisabled
                ? noop
                : () => {
                    if (googleLinked) {
                      setConfirmAction('unlink_google');
                      setConfirmOpen(true);
                    } else {
                      void handleAccountAction('idp_link:google');
                    }
                  }
            }
          />
          <ListRow
            icon={DevicesIcon}
            title={t('account.sessions')}
            disabled={guest}
            trailing={guest ? 'none' : 'chevron'}
            onPress={guest ? noop : () => router.push('/settings/sessions')}
          />
          <ListRow
            icon={GlobeIcon}
            title={t('account.language')}
            value={
              <Text size="sm" className="text-muted-foreground">
                {t(`languages.${currentLanguage}`)}
              </Text>
            }
            onPress={() => setLanguageOpen(true)}
          />
        </ListGroup>

        {sessionsWarning ? (
          <View className="gap-2">
            <Banner tone="warning">{t('account.sessionsScreen.revocationIncomplete')}</Banner>
            <Button variant="outline" onPress={() => router.push('/settings/sessions')}>
              <ButtonText>{t('account.sessionsScreen.view')}</ButtonText>
            </Button>
          </View>
        ) : null}
        {deleteHasMembers ? (
          <View className="gap-2">
            <Banner tone="error">{t('account.delete.errors.homeHasMembers')}</Banner>
            <Button variant="outline" onPress={() => router.push('/settings/home')}>
              <ButtonText>{t('account.delete.manageMembers')}</ButtonText>
            </Button>
          </View>
        ) : null}
        {deleteOfflineError ? <Banner tone="error">{deleteOfflineError}</Banner> : null}

        <ListGroup>
          <ListRow
            icon={TrashIcon}
            title={t('account.delete.title')}
            subtitle={t('account.delete.subtitle')}
            tone="danger"
            size="tall"
            trailing="none"
            disabled={needsAccountDisabled}
            onPress={needsAccountDisabled ? noop : handlePressDelete}
          />
        </ListGroup>
      </ScrollView>
    );
  };

  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader
          title={t('account.title')}
          backLabel={t('settings.back')}
          onBack={() => router.back()}
        />
      </View>
      {renderBody()}

      <NameSheet
        isOpen={nameOpen}
        initialName={(account.data?.full_name ?? me.data?.full_name ?? '').trim()}
        onClose={() => setNameOpen(false)}
      />

      <EmailSheet
        isOpen={emailOpen}
        currentEmail={account.data?.email ?? me.data?.email ?? ''}
        totp={totpEnabled}
        onSaved={(revoked) => setSessionsWarning(!revoked)}
        onClose={() => setEmailOpen(false)}
      />

      <PasswordSheet
        isOpen={passwordOpen}
        hasPassword={hasPassword}
        totp={totpEnabled}
        onSaved={(revoked) => setSessionsWarning(!revoked)}
        onClose={() => setPasswordOpen(false)}
      />

      {stepUpPurpose ? (
        <StepUpSheet
          purpose={stepUpPurpose}
          totp={totpEnabled}
          isOpen
          onClose={() => setStepUpPurpose(null)}
          onVerified={handleStepUpVerified}
        />
      ) : null}

      <Actionsheet isOpen={languageOpen} onClose={() => setLanguageOpen(false)}>
        <ActionsheetBackdrop />
        <ActionsheetContent>
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator />
          </ActionsheetDragIndicatorWrapper>
          <View className="w-full pb-4">
            <SheetHeader
              title={t('account.language')}
              closeLabel={t('settings.close')}
              onClose={() => setLanguageOpen(false)}
            />
            <View className="px-4 pt-2">
              <ChoiceGroup accessibilityLabel={t('account.language')}>
                {SUPPORTED_LANGUAGES.map((code) => (
                  <ChoiceItem
                    key={code}
                    label={t(`languages.${code}`)}
                    selected={currentLanguage === code}
                    onPress={() => handleSelectLanguage(code)}
                  />
                ))}
              </ChoiceGroup>
            </View>
          </View>
        </ActionsheetContent>
      </Actionsheet>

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
    </View>
  );
}
