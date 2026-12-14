import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { View } from 'react-native';

import { DeviceIcon } from '@/components/shared/device-icon';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { SectionLabel } from '@/components/shared/section-label';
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

/** The latest runs still on their way: icon, two lines and the time of each row. */
function RunRowSkeleton() {
  return (
    <Skeleton className="min-h-14 flex-row items-center gap-3 px-4 py-2">
      <Bone className="size-12 rounded-2xl" />
      <View className="flex-1 gap-1">
        <Bone className="h-6 w-1/2" />
        <Bone className="h-5 w-2/3" />
      </View>
      <Bone className="h-6 w-12" />
    </Skeleton>
  );
}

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
  const pending = loading && !activity;
  // With nothing to list, the way into the alerts is the whole section.
  if (!activity && !alert && !pending) {
    return (
      <ListGroup>
        <ListRow title={t('alerts.title')} onPress={openAlerts} />
      </ListGroup>
    );
  }
  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between">
        <SectionLabel>{activity || pending ? t('now.activity24') : t('alerts.title')}</SectionLabel>
        {activity || pending ? (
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
        {pending ? Array.from({ length: PREVIEW }, (_, i) => <RunRowSkeleton key={i} />) : null}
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
