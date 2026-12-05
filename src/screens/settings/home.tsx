import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Share, View } from 'react-native';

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
import { JoinHome } from '@/features/household/components/join-home';
import { useSetActiveHome } from '@/features/household/hooks/use-set-active-home';
import { provinces } from '@/features/household/mock-data';
import { homeQuery, householdKeys, householdSettingsQuery } from '@/features/household/queries';
import type { Home, HouseholdSettings } from '@/features/household/schemas';

import { HomeProfileForm } from './home-profile-form';
import { SettingsError, SettingsRow } from './settings-controls';
import { SettingsLayout, SettingsQuery } from './settings-layout';
import { SettingsSheet } from './settings-sheet';

type Member = HouseholdSettings['members'][number];
type Sheet = { kind: 'province' | 'invite' | 'leave' } | { kind: 'remove'; member: Member };

export function HomeSettings() {
  const { t } = useTranslation();
  const query = useQuery(homeQuery());
  return (
    <SettingsLayout title={t('settingsHub.home')}>
      <SettingsQuery query={query}>
        {(home) =>
          home && home.role !== 'viewer' ? (
            <Household key={home.id} home={home} />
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
  const query = useQuery(householdSettingsQuery(home.id));
  const client = useQueryClient();
  const setHome = useSetActiveHome();
  const [sheet, setSheet] = useState<Sheet>();
  const [sharingError, setSharingError] = useState(false);
  const owner = home.role === 'owner';

  const close = () => {
    setSheet(undefined);
    setSharingError(false);
  };

  function updateMembers(update: (members: Member[]) => Member[]) {
    client.setQueryData<HouseholdSettings>(
      householdKeys.settings(home.id),
      (data) => data && { ...data, members: update(data.members) },
    );
  }

  return (
    <SettingsQuery query={query}>
      {({ members, profile }) => (
        <>
          <Headline>{home.name}</Headline>
          <Card>
            <Text size="xs" className="text-primary-strong uppercase">
              {t('household.members')}
            </Text>
            {members.map((member) => (
              <View key={member.id} className="border-border gap-2 border-b py-3">
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1">
                    <Text bold>{member.name}</Text>
                    <Text size="sm" className="text-muted-foreground">
                      {t(`household.${member.role}`)}
                    </Text>
                  </View>
                  {owner && member.role === 'member' ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      accessibilityLabel={t('household.removeNamed', { name: member.name })}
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
                    onChange={(detail) =>
                      updateMembers((list) =>
                        list.map((item) => (item.id === member.id ? { ...item, detail } : item)),
                      )
                    }
                  />
                )}
              </View>
            ))}
            {owner && (
              <SettingsRow
                label={t('household.invite')}
                onPress={() => setSheet({ kind: 'invite' })}
              />
            )}
          </Card>

          {owner ? (
            <HomeProfileForm
              home={home}
              profile={profile}
              openProvince={() => setSheet({ kind: 'province' })}
            />
          ) : (
            <Button variant="outline" onPress={() => setSheet({ kind: 'leave' })}>
              <ButtonText>{t('household.leave')}</ButtonText>
            </Button>
          )}

          {sheet?.kind === 'province' && (
            <SettingsSheet title={t('household.province')} onClose={close}>
              <ActionsheetScrollView className="shrink">
                {[null, ...provinces].map((province) => (
                  <ActionsheetItem
                    key={province ?? 'unset'}
                    onPress={() => {
                      setHome({ ...home, province });
                      close();
                    }}
                  >
                    <ActionsheetItemText>{province ?? t('household.unset')}</ActionsheetItemText>
                  </ActionsheetItem>
                ))}
              </ActionsheetScrollView>
            </SettingsSheet>
          )}
          {sheet?.kind === 'invite' && (
            <SettingsSheet title={t('household.invite')} onClose={close}>
              <Text bold size="2xl" selectable>
                DEMO01
              </Text>
              <Text size="sm" className="text-muted-foreground">
                {t('household.inviteExpiry')}
              </Text>
              {sharingError && <SettingsError>{t('household.shareError')}</SettingsError>}
              <Button
                onPress={() => {
                  setSharingError(false);
                  void Share.share({ message: t('household.shareCode', { code: 'DEMO01' }) }).catch(
                    () => setSharingError(true),
                  );
                }}
              >
                <ButtonText>{t('household.share')}</ButtonText>
              </Button>
            </SettingsSheet>
          )}
          {sheet?.kind === 'remove' && (
            <SettingsSheet
              title={t('household.removeNamed', { name: sheet.member.name })}
              onClose={close}
            >
              <Text>{t('household.removeLoss')}</Text>
              <Button
                variant="destructive"
                onPress={() => {
                  updateMembers((list) => list.filter((member) => member.id !== sheet.member.id));
                  close();
                }}
              >
                <ButtonText>{t('household.confirmRemoval')}</ButtonText>
              </Button>
            </SettingsSheet>
          )}
          {sheet?.kind === 'leave' && (
            <SettingsSheet title={t('household.leave')} onClose={close}>
              <Text>{t('household.leaveLoss')}</Text>
              <Button
                variant="destructive"
                onPress={() => {
                  close();
                  setHome(null);
                }}
              >
                <ButtonText>{t('household.confirmLeave')}</ButtonText>
              </Button>
            </SettingsSheet>
          )}
        </>
      )}
    </SettingsQuery>
  );
}
