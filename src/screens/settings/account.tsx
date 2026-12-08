import { onlineManager } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Banner } from '@/components/banner';
import { ChoiceGroup, ChoiceItem } from '@/components/choice';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { DetailHeader } from '@/components/detail-header';
import { ListGroup, ListRow } from '@/components/list-group';
import { SheetHeader } from '@/components/sheet-header';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EditIcon, GlobeIcon, PhoneIcon, TrashIcon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { env } from '@/env';
import { isGuestEmail } from '@/features/auth/guest';
import { useAccountAction } from '@/features/auth/hooks/use-account-action';
import { useSignOut } from '@/features/auth/hooks/use-sign-out';
import {
  deleteAccountErrorKey,
  isOfflineDeleteError,
} from '@/features/profile/delete-account-error';
import { useDeleteAccount } from '@/features/profile/hooks/use-delete-account';
import { useMe } from '@/features/profile/hooks/use-me';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '@/i18n';
import type { AccountAction } from '@/lib/auth-service';
import { errorMessage } from '@/lib/errors';
import { useAuthStore } from '@/stores/auth-store';
import { usePreferencesStore } from '@/stores/preferences-store';
import { showSnackbar } from '@/stores/snackbar-store';

import { initialsOf } from './initials';
import { KeyIcon, ShieldLockIcon } from './settings-icons';

const noop = () => undefined;

export default function AccountScreen() {
  const { t, i18n } = useTranslation();
  const [languageOpen, setLanguageOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteOfflineError, setDeleteOfflineError] = useState<string | null>(null);

  const authUser = useAuthStore((s) => s.user);
  const storedLanguage = usePreferencesStore((s) => s.language);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);

  const me = useMe();
  const accountAction = useAccountAction();
  const signOut = useSignOut();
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

  const handleOpenSessions = async () => {
    try {
      await WebBrowser.openBrowserAsync(`${env.EXPO_PUBLIC_KEYCLOAK_URL}/account`);
    } catch {
      showSnackbar(t('account.actionStatus.openFailed'));
    }
  };

  const handleSelectLanguage = (next: SupportedLanguage) => {
    setLanguage(next);
    setLanguageOpen(false);
  };

  const handleConfirmDelete = async () => {
    if (!onlineManager.isOnline()) {
      setDeleteOpen(false);
      setDeleteOfflineError(t('account.delete.offline'));
      return;
    }
    try {
      await deleteAccount.mutateAsync();
      setDeleteOpen(false);
    } catch (error) {
      setDeleteOpen(false);
      if (isOfflineDeleteError(error)) {
        setDeleteOfflineError(t('account.delete.offline'));
        return;
      }
      const key = deleteAccountErrorKey(error);
      showSnackbar(key ? t(key) : errorMessage(error, t));
    }
  };

  const renderBody = () => {
    if (!me.data) {
      if (me.isError) return <ErrorState error={me.error} onRetry={() => void me.refetch()} />;
      if (me.fetchStatus === 'paused') return <OfflineState />;
      return <LoadingState />;
    }

    const guest = isGuestEmail(me.data.email ?? authUser?.email);
    const fullName = me.data.full_name?.trim() || null;
    const displayName = guest ? t('settings.guest.name') : (fullName ?? me.data.email);
    const actionDisabled = guest || accountAction.isPending;

    return (
      <ScrollView className="flex-1" contentContainerClassName="gap-3 px-4 pt-2 pb-8">
        {me.isError ? (
          <ErrorState className="flex-none" error={me.error} onRetry={() => void me.refetch()} />
        ) : null}

        <Card>
          <View className="flex-row items-center gap-3">
            <Avatar initials={initialsOf(displayName, 'K')} tone="me" />
            <View className="min-w-0 flex-1 gap-0.5">
              <Text size="lg" className="text-foreground font-semibold">
                {displayName}
              </Text>
              <Text size="sm" className="text-muted-foreground">
                {me.data.email}
              </Text>
            </View>
          </View>
        </Card>

        <ListGroup>
          <ListRow
            icon={EditIcon}
            title={t('account.editName')}
            value={
              fullName ? (
                <Text size="sm" className="text-muted-foreground">
                  {fullName}
                </Text>
              ) : undefined
            }
            disabled={actionDisabled}
            trailing={guest ? 'none' : 'chevron'}
            className={guest ? 'opacity-40' : undefined}
            onPress={guest ? noop : () => void handleAccountAction('UPDATE_PROFILE')}
          />
          <ListRow
            icon={KeyIcon}
            title={t('account.password')}
            disabled={actionDisabled}
            trailing={guest ? 'none' : 'chevron'}
            className={guest ? 'opacity-40' : undefined}
            onPress={guest ? noop : () => void handleAccountAction('UPDATE_PASSWORD')}
          />
          <ListRow
            icon={ShieldLockIcon}
            title={t('account.twoFactor')}
            disabled={actionDisabled}
            trailing={guest ? 'none' : 'chevron'}
            className={guest ? 'opacity-40' : undefined}
            onPress={guest ? noop : () => void handleAccountAction('CONFIGURE_TOTP')}
          />
          <ListRow
            icon={PhoneIcon}
            title={t('account.sessions')}
            disabled={guest}
            trailing={guest ? 'none' : 'chevron'}
            className={guest ? 'opacity-40' : undefined}
            onPress={guest ? noop : () => void handleOpenSessions()}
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

        <Button
          variant="outline"
          isDisabled={signOut.isPending}
          onPress={() => signOut.mutate()}
          className="w-full"
        >
          <ButtonText>{t('account.signOut')}</ButtonText>
        </Button>

        {deleteOfflineError ? <Banner tone="error">{deleteOfflineError}</Banner> : null}

        <ListGroup>
          <ListRow
            icon={TrashIcon}
            title={t('account.delete.title')}
            subtitle={t('account.delete.subtitle')}
            tone="danger"
            size="tall"
            trailing="none"
            disabled={guest}
            className={guest ? 'opacity-40' : undefined}
            onPress={
              guest
                ? noop
                : () => {
                    setDeleteOfflineError(null);
                    setDeleteOpen(true);
                  }
            }
          />
        </ListGroup>
      </ScrollView>
    );
  };

  return (
    <View className="bg-background flex-1">
      <View className="px-4 py-2">
        <DetailHeader
          title={t('account.title')}
          backLabel={t('settings.back')}
          onBack={() => router.back()}
        />
      </View>
      {renderBody()}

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
