import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DeviceIcon } from '@/components/device-icon';
import { ListGroup, ListRow } from '@/components/list-group';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { Device } from '@/features/devices/schemas';
import type { Activity } from '@/features/energy/schemas';
import { formatNumber, formatVnDayLabel } from '@/lib/format';

const PREVIEW = 5;

export function ActivityList({ activity, devices }: { activity: Activity[]; devices: Device[] }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const [expanded, setExpanded] = useState(false);
  const types = new Map(devices.map((d) => [d.id, d.catalogType ?? d.type]));
  return (
    <View className="gap-2">
      <Text
        accessibilityRole="header"
        size="xs"
        bold
        className="text-muted-foreground tracking-wide uppercase"
      >
        {t('now.today')}
      </Text>
      {activity.length ? (
        <ListGroup>
          {(expanded ? activity : activity.slice(0, PREVIEW)).map((run) => (
            <ListRow
              key={`${run.device}.${run.start}`}
              leading={<DeviceIcon type={types.get(run.device) ?? 'unknown'} />}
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
