import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as WebBrowser from 'expo-web-browser';

import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { env } from '@/env';
import { useAccountAction } from '@/features/auth/hooks/use-account-action';
import { isGuestEmail } from '@/features/auth/guest';
import { useMe } from '@/features/profile/hooks/use-me';
import { homeQuery } from '@/features/household/queries';
import { useDeleteAccount } from '@/features/profile/hooks/use-delete-account';
import { ProfileCard } from '@/features/profile/components/profile-card';
import { errorCode } from '@/lib/errors';

import { SettingsError, SettingsRow } from './settings-controls';
import { SettingsLayout, SettingsQuery } from './settings-layout';
import { SettingsSheet } from './settings-sheet';

// Each row opens Keycloak (kc_action) or its account console in the system browser.
const keycloakActions = {
  edit: 'UPDATE_PROFILE',
  password: 'UPDATE_PASSWORD',
  twoFactor: 'CONFIGURE_TOTP',
} as const;
const accountConsoleUrl = `${env.EXPO_PUBLIC_KEYCLOAK_URL}/account/`;

// The backend's refusals of DELETE /users/me, by `code`; anything else is "try again".
const deletionErrors: Record<string, string> = {
  home_has_members: 'account.homeHasMembers',
  account_deleting: 'account.deleting',
};

export function AccountSettings() {
  const { t } = useTranslation();
  const home = useQuery(homeQuery());
  const guest = isGuestEmail(useMe().data?.email);
  return (
    <SettingsLayout title={t('settingsHub.account')}>
      <ProfileCard />
      <SettingsQuery query={home}>
        {(activeHome) => <AccountActions role={guest ? 'viewer' : activeHome?.role} />}
      </SettingsQuery>
    </SettingsLayout>
  );
}

function AccountActions({ role }: { role?: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [browserFailed, setBrowserFailed] = useState(false);
  const action = useAccountAction();
  const actionError =
    action.data === 'mismatch'
      ? t('account.actionMismatch')
      : action.isError || action.data === 'error'
        ? t('account.actionFailed')
        : null;
  const deletion = useDeleteAccount();

  function close() {
    if (deletion.isPending) return;
    deletion.reset();
    setOpen(false);
  }

  return (
    <>
      {role !== 'viewer' && (
        <Card>
          {(Object.keys(keycloakActions) as (keyof typeof keycloakActions)[]).map((name) => (
            <SettingsRow
              key={name}
              label={t(`account.${name}`)}
              // A second tap while the browser step runs would start a second flow.
              onPress={() => !action.isPending && action.mutate(keycloakActions[name])}
            />
          ))}
          <SettingsRow
            label={t('account.sessions')}
            onPress={() => {
              setBrowserFailed(false);
              WebBrowser.openBrowserAsync(accountConsoleUrl).catch(() => setBrowserFailed(true));
            }}
          />
          {(actionError ?? (browserFailed ? t('account.actionFailed') : null)) && (
            <SettingsError>{actionError ?? t('account.actionFailed')}</SettingsError>
          )}
        </Card>
      )}
      <Button variant="outline" onPress={() => setOpen(true)}>
        <ButtonText>{t('account.delete')}</ButtonText>
      </Button>
      {open && (
        <SettingsSheet title={t('account.delete')} onClose={close}>
          <Text>{t('account.losesProfile')}</Text>
          <Text>{t('account.losesData')}</Text>
          <Text>{t('account.losesChats')}</Text>
          {deletion.isError && (
            <SettingsError>
              {t(deletionErrors[errorCode(deletion.error) ?? ''] ?? 'account.retry')}
            </SettingsError>
          )}
          <Button
            variant="destructive"
            isDisabled={deletion.isPending}
            onPress={() => deletion.mutate()}
          >
            <ButtonText>{t('account.confirm')}</ButtonText>
          </Button>
        </SettingsSheet>
      )}
    </>
  );
}
