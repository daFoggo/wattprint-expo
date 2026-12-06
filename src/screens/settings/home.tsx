import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Share, View } from 'react-native';

import { EmptyState } from '@/components/states/empty-state';
import { Headline } from '@/components/headline';
import { SegmentedControl } from '@/components/segmented-control';
import {
  ActionsheetItem,
  ActionsheetItemText,
  ActionsheetScrollView,
} from '@/components/ui/actionsheet';
import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { isGuestEmail } from '@/features/auth/guest';
import { useMe } from '@/features/profile/hooks/use-me';
import {
  createInvite,
  leaveHome,
  removeMember,
  setMemberDetail,
  updateHome,
} from '@/features/household/api';
import { JoinHome } from '@/features/household/components/join-home';
import { useHomeErrorText } from '@/features/household/hooks/use-home-error';
import { useSetActiveHome } from '@/features/household/hooks/use-set-active-home';
import { homeQuery, membersQuery, provincesQuery } from '@/features/household/queries';
import type { Home, Member } from '@/features/household/schemas';

import { HomeProfileForm } from './home-profile-form';
import { SettingsError, SettingsRow } from './settings-controls';
import { SettingsLayout, SettingsQuery } from './settings-layout';
import { SettingsSheet } from './settings-sheet';

type Sheet = { kind: 'province' | 'invite' | 'leave' } | { kind: 'remove'; member: Member };

export function HomeSettings() {
  const { t } = useTranslation();
  const query = useQuery(homeQuery());
  // A demo guest cannot join a home (403 guest_cannot_join): no code form for them.
  const guest = isGuestEmail(useMe().data?.email);
  return (
    <SettingsLayout title={t('settingsHub.home')}>
      <SettingsQuery query={query}>
        {(home) =>
          home && home.role !== 'viewer' ? (
            <Household key={home.id} home={home} />
          ) : // A guest has nothing to manage: say so instead of a blank page.
          guest ? (
            <EmptyState title={t('noHome.guestCannotJoin')} />
          ) : (
            <Card>
              <JoinHome />
            </Card>
          )
        }
      </SettingsQuery>
    </SettingsLayout>
  );
}

function Household({ home }: { home: Home }) {
  const { t } = useTranslation();
  const provinces = useQuery(provincesQuery()).data ?? [];
  const membersQ = useQuery(membersQuery(home.id));
  const client = useQueryClient();
  const setHome = useSetActiveHome();
  const errorText = useHomeErrorText();
  const [sheet, setSheet] = useState<Sheet>();
  const [sharingError, setSharingError] = useState(false);
  const owner = home.role === 'owner';

  const refreshMembers = () =>
    client.invalidateQueries({ queryKey: membersQuery(home.id).queryKey });
  const invite = useMutation({ mutationFn: () => createInvite() });
  const detail = useMutation({
    mutationFn: (v: { id: string; detail: Member['detail'] }) => setMemberDetail(v.id, v.detail),
    onSettled: refreshMembers,
  });
  const remove = useMutation({
    mutationFn: (id: string) => removeMember(id),
    onSuccess: () => {
      close();
      return refreshMembers();
    },
  });
  const leave = useMutation({
    mutationFn: () => leaveHome(),
    onSuccess: () => {
      close();
      setHome(null);
    },
  });
  const province = useMutation({
    mutationFn: (code: string | null) => updateHome({ province_code: code }),
    onSuccess: (updated) => {
      close();
      setHome(updated);
    },
  });
  function close() {
    // A sheet's error belongs to that sheet: do not show it again on the next open.
    remove.reset();
    leave.reset();
    province.reset();
    setSheet(undefined);
    setSharingError(false);
  }

  const failure = detail.error;

  return (
    <>
      <Headline>{home.name}</Headline>
      <Card>
        <Text size="xs" className="text-primary-strong uppercase">
          {t('household.members')}
        </Text>
        <SettingsQuery query={membersQ}>
          {(members) =>
            members.map((member) => (
              <View key={member.id} className="border-border gap-2 border-b py-3">
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1">
                    <Text bold>{member.name || t('household.member')}</Text>
                    <Text size="sm" className="text-muted-foreground">
                      {t(`household.${member.role}`)}
                    </Text>
                  </View>
                  {owner && member.role === 'member' ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      accessibilityLabel={t('household.removeNamed', {
                        name: member.name || t('household.member'),
                      })}
                      onPress={() => setSheet({ kind: 'remove', member })}
                    >
                      <ButtonText>{t('household.remove')}</ButtonText>
                    </Button>
                  ) : (
                    <Text size="sm" className="text-muted-foreground">
                      {t(`household.${member.detail}`)}
                    </Text>
                  )}
                </View>
                {owner && member.role === 'member' && (
                  <SegmentedControl
                    value={member.detail}
                    options={[
                      { value: 'hourly', label: t('household.hourly') },
                      { value: 'daily', label: t('household.daily') },
                    ]}
                    onChange={(value) => detail.mutate({ id: member.id, detail: value })}
                  />
                )}
              </View>
            ))
          }
        </SettingsQuery>
        {failure && <SettingsError>{errorText(failure)}</SettingsError>}
        {owner && (
          <SettingsRow
            label={t('household.invite')}
            onPress={() => {
              invite.mutate();
              setSheet({ kind: 'invite' });
            }}
          />
        )}
      </Card>

      {owner ? (
        <HomeProfileForm home={home} openProvince={() => setSheet({ kind: 'province' })} />
      ) : (
        <Button variant="outline" onPress={() => setSheet({ kind: 'leave' })}>
          <ButtonText>{t('household.leave')}</ButtonText>
        </Button>
      )}

      {sheet?.kind === 'province' && (
        <SettingsSheet title={t('household.province')} onClose={close}>
          {province.isError && <SettingsError>{errorText(province.error)}</SettingsError>}
          <ActionsheetScrollView className="shrink">
            {[{ code: null, name: t('household.unset') }, ...provinces].map((option) => (
              <ActionsheetItem
                key={option.code ?? 'unset'}
                isDisabled={province.isPending}
                onPress={() => province.mutate(option.code)}
              >
                <ActionsheetItemText>{option.name}</ActionsheetItemText>
              </ActionsheetItem>
            ))}
          </ActionsheetScrollView>
        </SettingsSheet>
      )}
      {sheet?.kind === 'invite' && (
        <SettingsSheet title={t('household.invite')} onClose={close}>
          {invite.isError && <SettingsError>{errorText(invite.error)}</SettingsError>}
          {invite.data && (
            <>
              <Text bold size="2xl" selectable>
                {invite.data.code}
              </Text>
              <Text size="sm" className="text-muted-foreground">
                {t('household.inviteExpiry')}
              </Text>
            </>
          )}
          {sharingError && <SettingsError>{t('household.shareError')}</SettingsError>}
          <Button
            isDisabled={!invite.data}
            onPress={() => {
              setSharingError(false);
              void Share.share({
                message: t('household.shareCode', { code: invite.data?.code }),
              }).catch(() => setSharingError(true));
            }}
          >
            <ButtonText>{t('household.share')}</ButtonText>
          </Button>
        </SettingsSheet>
      )}
      {sheet?.kind === 'remove' && (
        <SettingsSheet
          title={t('household.removeNamed', { name: sheet.member.name || t('household.member') })}
          onClose={close}
        >
          <Text>{t('household.removeLoss')}</Text>
          {remove.isError && <SettingsError>{errorText(remove.error)}</SettingsError>}
          <Button
            variant="destructive"
            isDisabled={remove.isPending}
            onPress={() => remove.mutate(sheet.member.id)}
          >
            <ButtonText>{t('household.confirmRemoval')}</ButtonText>
          </Button>
        </SettingsSheet>
      )}
      {sheet?.kind === 'leave' && (
        <SettingsSheet title={t('household.leave')} onClose={close}>
          <Text>{t('household.leaveLoss')}</Text>
          {leave.isError && <SettingsError>{errorText(leave.error)}</SettingsError>}
          <Button variant="destructive" isDisabled={leave.isPending} onPress={() => leave.mutate()}>
            <ButtonText>{t('household.confirmLeave')}</ButtonText>
          </Button>
        </SettingsSheet>
      )}
    </>
  );
}
