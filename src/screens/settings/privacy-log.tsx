import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EmptyState } from '@/components/states/empty-state';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { outboundQuery } from '@/features/privacy/queries';
import { groupOutbound } from '@/features/privacy/schemas';

import { SettingsStatus } from './settings-controls';
import { SettingsLayout, SettingsQuery } from './settings-layout';

export function PrivacyLog() {
  const { t, i18n } = useTranslation();
  const query = useQuery(outboundQuery());
  const day = (date: string) =>
    new Date(`${date}T12:00:00+07:00`).toLocaleDateString(i18n.language, {
      timeZone: 'Asia/Ho_Chi_Minh',
    });

  return (
    <SettingsLayout title={t('privacy.log')}>
      <SettingsQuery query={query}>
        {({ rows, missing }) => {
          const groups = groupOutbound(rows);
          const days = [...new Set(groups.map((g) => g.day))];
          return (
            <>
              {missing && <SettingsStatus>{t('privacy.logMissing')}</SettingsStatus>}
              {groups.length === 0 ? (
                <EmptyState title={t('privacy.logEmpty')} />
              ) : (
                days.map((date) => (
                  <Card key={date}>
                    <Text size="xs" className="text-primary-strong uppercase">
                      {day(date)}
                    </Text>
                    {groups
                      .filter((g) => g.day === date)
                      .map((g) => (
                        <View key={JSON.stringify([g.party, g.data, g.detail])} className="py-2">
                          <Text bold>{g.party}</Text>
                          <Text size="sm" className="text-muted-foreground">
                            {g.data.join(', ')}
                            {(g.detail === 'hourly' || g.detail === 'daily') &&
                              ` · ${t(`privacy.${g.detail}`)}`}
                            {g.count > 1 && ` · ×${g.count}`}
                          </Text>
                        </View>
                      ))}
                  </Card>
                ))
              )}
            </>
          );
        }}
      </SettingsQuery>
    </SettingsLayout>
  );
}
