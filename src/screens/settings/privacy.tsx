import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SegmentedControl } from '@/components/segmented-control';
import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { copilotKeys } from '@/features/copilot/queries';
import { homeQuery, membersQuery } from '@/features/household/queries';
import {
  useExportData,
  useSetAiDetail,
  useSetConsent,
} from '@/features/privacy/hooks/use-privacy-actions';
import { privacyErrorKey } from '@/features/privacy/privacy-error';
import { aiHomeQuery, consentsQuery, keptQuery } from '@/features/privacy/queries';

import { SettingsError, SettingsRow, SettingsStatus, SettingsSwitch } from './settings-controls';
import { SettingsLayout, SettingsQuery } from './settings-layout';
import { EraseHistorySheet } from './privacy-erase';
import { SettingsSheet } from './settings-sheet';

const aiRows = ['aiDevices', 'aiTraining', 'aiWappi', 'aiMask'] as const;

export function PrivacySettings() {
  const { t, i18n } = useTranslation();
  const client = useQueryClient();
  const home = useQuery(homeQuery()).data;
  const consents = useQuery(consentsQuery());
  const kept = useQuery({ ...keptQuery(), enabled: !!home });
  const aiHome = useQuery({ ...aiHomeQuery(), enabled: !!home });
  const members = useQuery({
    ...membersQuery(home?.id ?? ''),
    enabled: !!home && home.role !== 'viewer',
  });
  const setConsent = useSetConsent();
  const setAiDetail = useSetAiDetail();
  const exportData = useExportData();
  const [sheet, setSheet] = useState<'erase' | 'chats' | 'ai'>();
  const [status, setStatus] = useState<'erased' | 'chatsDeleted' | 'exported'>();
  const owner = home?.role === 'owner';
  const close = () => setSheet(undefined);
  const writeError = setConsent.error ?? setAiDetail.error;

  const day = (date: string) =>
    new Date(`${date}T12:00:00+07:00`).toLocaleDateString(i18n.language, {
      timeZone: 'Asia/Ho_Chi_Minh',
    });

  return (
    <SettingsLayout title={t('settingsHub.privacy')}>
      <SettingsQuery query={consents}>
        {(list) => {
          const granted = (purpose: 'wappi' | 'voice') =>
            list.find((c) => c.purpose === purpose)?.granted ?? false;
          // Consents belong to the user, not the home: a viewer can still withdraw them.
          const toggle = (purpose: 'wappi' | 'voice') => (value: boolean) =>
            setConsent.mutate({ purpose, granted: value });
          return (
            <>
              <Card>
                <Text size="xs" className="text-primary-strong uppercase">
                  {t('privacy.outside')}
                </Text>
                <SettingsSwitch
                  label={t('privacy.wappi')}
                  value={granted('wappi')}
                  onChange={toggle('wappi')}
                  disabled={setConsent.isPending}
                />
                <SettingsSwitch
                  label={t('privacy.voice')}
                  value={granted('voice')}
                  onChange={toggle('voice')}
                  disabled={setConsent.isPending}
                />
                {owner && aiHome.data && (
                  <>
                    <Text size="sm">{t('privacy.level')}</Text>
                    <SegmentedControl
                      value={aiHome.data.ai_detail_effective}
                      options={[
                        { value: 'hourly', label: t('privacy.hourly') },
                        { value: 'daily', label: t('privacy.daily') },
                      ]}
                      onChange={(value) => setAiDetail.mutate(value)}
                    />
                  </>
                )}
                {writeError && <SettingsError>{t(privacyErrorKey(writeError))}</SettingsError>}
                <SettingsRow
                  label={t('privacy.log')}
                  onPress={() => router.push('/settings/privacy-log')}
                />
              </Card>

              {home && (
                <SettingsQuery query={kept}>
                  {(data) =>
                    data && (
                      <Card>
                        <Text size="xs" className="text-primary-strong uppercase">
                          {t('privacy.kept')}
                        </Text>
                        {data.levels.map((row) => (
                          <View key={row.level} className="py-1">
                            <View className="flex-row justify-between gap-3">
                              <Text className="flex-1">{t(`privacy.levels.${row.level}`)}</Text>
                              <Text bold>
                                {row.keep_days === null
                                  ? t('privacy.forever')
                                  : t('privacy.days', { count: row.keep_days })}
                              </Text>
                            </View>
                            <Text size="sm" className="text-muted-foreground">
                              {row.oldest
                                ? t('privacy.oldest', { date: day(row.oldest) })
                                : t('privacy.none')}
                            </Text>
                          </View>
                        ))}
                      </Card>
                    )
                  }
                </SettingsQuery>
              )}

              {members.data && (
                <Card>
                  <Text size="xs" className="text-primary-strong uppercase">
                    {t('household.members')}
                  </Text>
                  {members.data.map((member) => (
                    <View key={member.id} className="flex-row justify-between gap-3 py-1">
                      <Text className="flex-1">{member.name || t('household.member')}</Text>
                      <Text size="sm" className="text-muted-foreground">
                        {t(`household.${member.role}`)}
                      </Text>
                    </View>
                  ))}
                </Card>
              )}

              <Card>
                {kept.data?.can_erase && (
                  <SettingsRow label={t('privacy.erase')} onPress={() => setSheet('erase')} />
                )}
                <SettingsRow label={t('privacy.chats')} onPress={() => setSheet('chats')} />
                <SettingsRow
                  label={t('privacy.export')}
                  onPress={() => {
                    setStatus(undefined);
                    if (!exportData.isPending)
                      exportData.mutate(undefined, { onSuccess: () => setStatus('exported') });
                  }}
                />
                <SettingsRow label={t('privacy.ai')} onPress={() => setSheet('ai')} />
                {status && <SettingsStatus>{t(`privacy.${status}`)}</SettingsStatus>}
                {exportData.isError && !status && (
                  <SettingsError>{t('privacy.exportFailed')}</SettingsError>
                )}
              </Card>
            </>
          );
        }}
      </SettingsQuery>

      {sheet === 'erase' && (
        <EraseHistorySheet onClose={close} onErased={() => setStatus('erased')} />
      )}
      {sheet === 'chats' && (
        <SettingsSheet title={t('privacy.chats')} onClose={close}>
          <Text>{t('privacy.chatsQuestion')}</Text>
          <Button
            variant="destructive"
            onPress={() => {
              // A fetch still in flight would bring the old conversations back.
              void client.cancelQueries({ queryKey: copilotKeys.conversations() });
              client.setQueryData(copilotKeys.conversations(), []);
              setStatus('chatsDeleted');
              close();
            }}
          >
            <ButtonText>{t('privacy.confirmChats')}</ButtonText>
          </Button>
        </SettingsSheet>
      )}
      {sheet === 'ai' && (
        <SettingsSheet title={t('privacy.ai')} onClose={close}>
          {aiRows.map((row) => (
            <Text key={row}>{t(`privacy.${row}`)}</Text>
          ))}
        </SettingsSheet>
      )}
    </SettingsLayout>
  );
}
