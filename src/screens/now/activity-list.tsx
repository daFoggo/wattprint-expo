import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListGroup, ListRow } from '@/components/list-group';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { Activity } from '@/features/energy/schemas';
import { formatNumber, formatVnDayLabel } from '@/lib/format';

const PREVIEW = 5;

export function ActivityList({ activity }: { activity: Activity[] }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const [expanded, setExpanded] = useState(false);
  return (
    <View className="gap-2">
      <Text accessibilityRole="header" size="lg" bold>
        {t('now.today')}
      </Text>
      {activity.length ? (
        <ListGroup>
          {(expanded ? activity : activity.slice(0, PREVIEW)).map((run) => (
            <ListRow
              key={`${run.device}.${run.start}`}
              title={run.name}
              subtitle={
                run.end === null
                  ? t('now.activeRun')
                  : t('now.minuteRun', {
                      minutes: Math.max(1, Math.round((run.end - run.start) / 60_000)),
                      kwh: t('plan.kwh', {
                        kwh: formatNumber(run.kwh, locale, { maximumFractionDigits: 2 }),
                      }),
                    })
              }
              value={formatVnDayLabel(run.at, locale, { hour: 'numeric', minute: '2-digit' })}
              onPress={() => router.push({ pathname: '/devices/[id]', params: { id: run.device } })}
            />
          ))}
          {activity.length > PREVIEW ? (
            <Button variant="ghost" onPress={() => setExpanded(!expanded)}>
              <ButtonText>{t(expanded ? 'now.showLess' : 'now.allDay')}</ButtonText>
            </Button>
          ) : null}
        </ListGroup>
      ) : (
        <Text size="sm" className="text-muted-foreground">
          {t('now.noActivity')}
        </Text>
      )}
    </View>
  );
}
