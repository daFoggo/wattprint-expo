import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EmptyState } from '@/components/states/empty-state';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { disclosuresQuery } from '@/features/privacy/queries';
import type { Disclosure } from '@/features/privacy/schemas';

import { SettingsLayout, SettingsQuery } from './settings-layout';

export function PrivacyLog() {
  const { t, i18n } = useTranslation();
  const query = useQuery(disclosuresQuery());
  const day = (date: string) =>
    new Date(`${date}T12:00:00+07:00`).toLocaleDateString(i18n.language, {
      timeZone: 'Asia/Ho_Chi_Minh',
    });

  const byDay = (items: Disclosure[]) =>
    items.reduce<Record<string, Disclosure[]>>((days, item) => {
      (days[item.at.slice(0, 10)] ??= []).push(item);
      return days;
    }, {});

  return (
    <SettingsLayout title={t('privacy.log')}>
      <SettingsQuery query={query}>
        {(items) =>
          items.length === 0 ? (
            <EmptyState title={t('privacy.logEmpty')} />
          ) : (
            Object.entries(byDay(items)).map(([date, entries]) => (
              <Card key={date}>
                <Text size="xs" className="text-primary-strong uppercase">
                  {day(date)}
                </Text>
                {entries.map((entry) => (
                  <View key={entry.id} className="py-2">
                    <Text bold>{entry.recipient}</Text>
                    <Text size="sm" className="text-muted-foreground">
                      {t(`privacy.kinds.${entry.kind}`)}
                      {entry.level && ` · ${t(`privacy.${entry.level}`)}`}
                    </Text>
                  </View>
                ))}
              </Card>
            ))
          )
        }
      </SettingsQuery>
    </SettingsLayout>
  );
}
