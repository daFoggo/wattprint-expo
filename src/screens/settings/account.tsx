import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { homeQuery, householdSettingsQuery } from '@/features/household/queries';
import { ProfileCard } from '@/features/profile/components/profile-card';
import { ApiError } from '@/lib/errors';
import { mockResponse } from '@/lib/mock';

import { SettingsError, SettingsRow, SettingsStatus } from './settings-controls';
import { SettingsLayout, SettingsQuery } from './settings-layout';
import { SettingsSheet } from './settings-sheet';

const actions = ['edit', 'password', 'twoFactor', 'sessions'] as const;
type AccountStatus = 'active' | 'account_deleting';
const accountStatusQuery = queryOptions({
  queryKey: ['account', 'mock-status'],
  queryFn: () => mockResponse<AccountStatus>(() => 'active'),
  staleTime: Infinity,
});

export function AccountSettings() {
  const { t } = useTranslation();
  const home = useQuery(homeQuery());
  return (
    <SettingsLayout title={t('settingsHub.account')}>
      <ProfileCard />
      <SettingsQuery query={home}>
        {(activeHome) => (
          <AccountActions
            ownerHomeId={activeHome?.role === 'owner' ? activeHome.id : undefined}
            role={activeHome?.role}
          />
        )}
      </SettingsQuery>
    </SettingsLayout>
  );
}

function AccountActions({ ownerHomeId, role }: { ownerHomeId?: string; role?: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const client = useQueryClient();
  const status = useQuery(accountStatusQuery);
  const deletion = useMutation({
    mutationFn: async () => {
      if (ownerHomeId) {
        const { members } = await client.query(householdSettingsQuery(ownerHomeId));
        if (members.some((member) => member.role === 'member')) {
          throw new ApiError(409, 'home_has_members', { detail: 'home_has_members' });
        }
      }
    },
    onSuccess: () => {
      client.setQueryData(accountStatusQuery.queryKey, 'account_deleting');
      setOpen(false);
    },
  });

  function close() {
    if (deletion.isPending) return;
    deletion.reset();
    setOpen(false);
  }

  return (
    <SettingsQuery query={status}>
      {(accountStatus) =>
        accountStatus === 'account_deleting' ? (
          <Card>
            <SettingsStatus>{t('account.deleting')}</SettingsStatus>
          </Card>
        ) : (
          <>
            {role !== 'viewer' && (
              <Card>
                {/* shortcut: kc_action and session actions are inert until auth-parity connects them. */}
                {actions.map((action) => (
                  <SettingsRow key={action} label={t(`account.${action}`)} onPress={() => {}} />
                ))}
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
                    {deletion.error instanceof ApiError &&
                    deletion.error.detail === 'home_has_members'
                      ? t('account.homeHasMembers')
                      : t('account.retry')}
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
        )
      }
    </SettingsQuery>
  );
}
