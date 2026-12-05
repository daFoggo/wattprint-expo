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
import { homeQuery } from '@/features/household/queries';
import { privacyKeys, privacyQuery } from '@/features/privacy/queries';
import type { Privacy } from '@/features/privacy/schemas';
import { useMockScenarioStore } from '@/stores/mock-scenario-store';

import { SettingsRow, SettingsStatus, SettingsSwitch } from './settings-controls';
import { SettingsLayout, SettingsQuery } from './settings-layout';
import { EraseHistorySheet } from './privacy-erase';
import { SettingsSheet } from './settings-sheet';

const aiRows = ['aiDevices', 'aiTraining', 'aiWappi', 'aiMask'] as const;

export function PrivacySettings() {
  const { t, i18n } = useTranslation();
  const client = useQueryClient();
  const home = useQuery(homeQuery()).data;
  const query = useQuery(privacyQuery());
  const wappi = useMockScenarioStore((s) => s.wappiConsent);
  const setWappi = useMockScenarioStore((s) => s.setWappiConsent);
  const [sheet, setSheet] = useState<'erase' | 'chats' | 'ai'>();
  const [status, setStatus] = useState<'erased' | 'chatsDeleted' | 'exported'>();
  const owner = home?.role === 'owner';
  const close = () => setSheet(undefined);

  const change = (patch: Partial<Privacy>) =>
    client.setQueryData<Privacy>(privacyKeys.settings(), (data) => data && { ...data, ...patch });
  const day = (date: string) =>
    new Date(`${date}T12:00:00+07:00`).toLocaleDateString(i18n.language, {
      timeZone: 'Asia/Ho_Chi_Minh',
    });

  return (
    <SettingsLayout title={t('settingsHub.privacy')}>
      <SettingsQuery query={query}>
        {({ voice, wappiLevel, kept }) => (
          <>
            <Card>
              <Text size="xs" className="text-primary-strong uppercase">
                {t('privacy.outside')}
              </Text>
              <SettingsSwitch label={t('privacy.wappi')} value={wappi} onChange={setWappi} />
              <SettingsSwitch
                label={t('privacy.voice')}
                value={voice}
                onChange={(value) => change({ voice: value })}
              />
              {owner && (
                <>
                  <Text size="sm">{t('privacy.level')}</Text>
                  <SegmentedControl
                    value={wappiLevel}
                    options={[
                      { value: 'hourly', label: t('privacy.hourly') },
                      { value: 'daily', label: t('privacy.daily') },
                    ]}
                    onChange={(value) => change({ wappiLevel: value })}
                  />
                </>
              )}
              <SettingsRow
                label={t('privacy.log')}
                onPress={() => router.push('/settings/privacy-log')}
              />
            </Card>

            {home && (
              <Card>
                <Text size="xs" className="text-primary-strong uppercase">
                  {t('privacy.kept')}
                </Text>
                {kept.map((row) => (
                  <View key={row.level} className="py-1">
                    <View className="flex-row justify-between gap-3">
                      <Text className="flex-1">{t(`privacy.levels.${row.level}`)}</Text>
                      <Text bold>
                        {row.keepDays === null
                          ? t('privacy.forever')
                          : t('privacy.days', { count: row.keepDays })}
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
            )}

            <Card>
              {owner && (
                <SettingsRow label={t('privacy.erase')} onPress={() => setSheet('erase')} />
              )}
              <SettingsRow label={t('privacy.chats')} onPress={() => setSheet('chats')} />
              <SettingsRow label={t('privacy.export')} onPress={() => setStatus('exported')} />
              <SettingsRow label={t('privacy.ai')} onPress={() => setSheet('ai')} />
              {status && <SettingsStatus>{t(`privacy.${status}`)}</SettingsStatus>}
            </Card>
          </>
        )}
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
