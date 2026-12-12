import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DeviceIcon } from '@/components/device-icon';
import { ListGroup, ListRow } from '@/components/list-group';
import { SectionLabel } from '@/components/section-label';
import { Text } from '@/components/ui/text';
import type { Device } from '@/features/devices/schemas';
import type { Activity } from '@/features/energy/schemas';
import { formatNumber, formatVnDayLabel } from '@/lib/format';

const PREVIEW = 5;

/** One run: the device, how long and how much, and when; opens the device. */
export function ActivityRunRow({ run, type }: { run: Activity; type: string }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  return (
    <ListRow
      leading={<DeviceIcon type={type} />}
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
  );
}

export const deviceTypes = (devices: Device[]) =>
  new Map(devices.map((d) => [d.id, d.catalogType ?? d.type]));

// The latest runs only; the whole day opens on its own screen (back closes it), so Now stays short.
export function ActivityList({ activity, devices }: { activity: Activity[]; devices: Device[] }) {
  const { t } = useTranslation();
  const types = deviceTypes(devices);
  return (
    <View className="gap-2">
      <SectionLabel>{t('now.activity24')}</SectionLabel>
      {activity.length ? (
        <ListGroup>
          {activity.slice(0, PREVIEW).map((run) => (
            <ActivityRunRow
              key={`${run.device}.${run.start}`}
              run={run}
              type={types.get(run.device) ?? 'unknown'}
            />
          ))}
          {activity.length > PREVIEW ? (
            <ListRow
              title={t('now.allDay', { count: activity.length })}
              titleWeight="regular"
              onPress={() => router.push('/activity')}
            />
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
