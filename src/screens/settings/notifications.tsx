import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { homeQuery } from '@/features/household/queries';
import { notificationKeys, notificationQuery } from '@/features/notifications/queries';
import type { NotificationPreferences } from '@/features/notifications/schemas';

import { SettingsSwitch } from './settings-controls';
import { SettingsLayout, SettingsQuery } from './settings-layout';

const mailTypes = ['anomalyEmail', 'tierEmail', 'weekly'] as const;
const alertTypes = ['anomalyAlert', 'tierAlert'] as const;

export function NotificationSettings() {
  const { t } = useTranslation();
  const home = useQuery(homeQuery()).data;
  const query = useQuery(notificationQuery());
  const client = useQueryClient();

  const change = (key: keyof NotificationPreferences) => (value: boolean) =>
    client.setQueryData<NotificationPreferences>(
      notificationKeys.preferences(),
      (data) => data && { ...data, [key]: value },
    );

  return (
    <SettingsLayout title={t('settingsHub.notifications')}>
      <SettingsQuery query={query}>
        {(settings) => (
          <>
            <Card>
              <Text size="xs" className="text-primary-strong uppercase">
                {t('notify.mail')}
              </Text>
              <SettingsSwitch
                label={t('notify.email')}
                value={settings.email}
                onChange={change('email')}
              />
              {mailTypes.map((kind) => (
                <SettingsSwitch
                  key={kind}
                  label={t(`notify.${kind}`)}
                  value={settings[kind]}
                  disabled={!settings.email}
                  onChange={change(kind)}
                />
              ))}
            </Card>
            {home && home.role !== 'viewer' && (
              <Card>
                <Text size="xs" className="text-primary-strong uppercase">
                  {t('notify.auto')}
                </Text>
                {alertTypes.map((kind) => (
                  <SettingsSwitch
                    key={kind}
                    label={t(`notify.${kind}`)}
                    value={settings[kind]}
                    onChange={change(kind)}
                  />
                ))}
              </Card>
            )}
          </>
        )}
      </SettingsQuery>
    </SettingsLayout>
  );
}
