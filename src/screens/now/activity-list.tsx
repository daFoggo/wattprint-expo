import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { LoadingState } from '@/components/states/loading-state';
import { View } from 'react-native';

import { DeviceIcon } from '@/components/device-icon';
import { ListGroup, ListRow } from '@/components/list-group';
import { SectionLabel } from '@/components/section-label';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { rowTitle, signalLabel } from '@/features/alerts/components/alert-sheet';
import { alertTime, isModelAlert } from '@/features/alerts/presentation';
import type { Alert } from '@/features/alerts/schemas';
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

/** What happened lately in one list: the open alert first, then the latest runs. */
export function ActivityList({
  activity,
  devices,
  alert,
  alertTitle,
  daily,
  loading,
}: {
  loading: boolean;
  activity?: Activity[];
  devices: Device[];
  alert?: Alert;
  alertTitle?: string;
  daily: boolean;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const types = deviceTypes(devices);
  const openAlerts = () => router.push('/alerts');
  // The list is on its way: hold its place so the screen does not jump.
  if (loading && !activity && !alert) return <LoadingState className="h-40 flex-none" />;
  // With nothing to list, the way into the alerts is the whole section.
  if (!activity && !alert) {
    return (
      <ListGroup>
        <ListRow title={t('alerts.title')} onPress={openAlerts} />
      </ListGroup>
    );
  }
  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between">
        <SectionLabel>{activity ? t('now.activity24') : t('alerts.title')}</SectionLabel>
        {activity ? (
          <Pressable
            accessibilityRole="button"
            onPress={openAlerts}
            className="min-h-12 justify-center px-2"
          >
            <Text size="sm" className="text-primary-strong font-semibold">
              {t('alerts.title')}
            </Text>
          </Pressable>
        ) : null}
      </View>
      <ListGroup>
        {alert && alertTitle ? (
          <ListRow
            leading={<DeviceIcon type={alert.device?.type ?? alert.kind} />}
            title={rowTitle(alert, alertTitle, t)}
            subtitle={isModelAlert(alert) ? signalLabel(alert, t) : undefined}
            value={daily ? undefined : alertTime(alert.ts, locale)}
            accessibilityLabel={alertTitle}
            onPress={openAlerts}
          />
        ) : null}
        {activity?.slice(0, PREVIEW).map((run) => (
          <ActivityRunRow
            key={`${run.device}.${run.start}`}
            run={run}
            type={types.get(run.device) ?? 'unknown'}
          />
        ))}
        {activity && activity.length > PREVIEW ? (
          <ListRow
            title={t('now.allDay', { count: activity.length })}
            titleWeight="regular"
            onPress={() => router.push('/activity')}
          />
        ) : null}
      </ListGroup>
      {activity && !activity.length ? (
        <Text size="sm" className="text-muted-foreground px-2">
          {t('now.noActivity')}
        </Text>
      ) : null}
    </View>
  );
}
