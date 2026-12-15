import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DeviceIcon } from '@/components/shared/device-icon';
import { ActionRow, ListGroup, RowChevron } from '@/components/shared/list-group';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Text } from '@/components/ui/text';
import { deviceShare, isUnmatchedDevice } from '@/features/devices/device-helpers';
import type { Device } from '@/features/devices/schemas';
import { formatMoneyShort, formatNumber } from '@/lib/format';
import { useLocale } from '@/i18n/use-locale';

/** The list on its way: icon, name and room, cost over share. */
export function DeviceListSkeleton() {
  return (
    <ListGroup>
      {[0, 1, 2, 3, 4].map((row) => (
        <View key={row} className="min-h-16 flex-row items-center gap-3 px-4 py-2">
          <Skeleton className="flex-1 flex-row items-center gap-3">
            <Bone className="size-12 rounded-2xl" />
            <View className="flex-1 gap-1">
              <Bone className="h-6 w-28" />
              <Bone className="h-5 w-20" />
            </View>
            <View className="items-end gap-1">
              <Bone className="h-6 w-16" />
              <Bone className="h-4 w-8" />
            </View>
          </Skeleton>
          <RowChevron />
        </View>
      ))}
    </ListGroup>
  );
}

export function DeviceList({
  devices,
  totalKwh,
  granularity,
  rate,
  onSelect,
}: {
  devices: readonly Device[];
  totalKwh: number;
  granularity: 'daily' | 'hourly';
  rate: number | null;
  onSelect?: (device: Device) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();

  return (
    <ListGroup>
      {devices.map((device) => {
        const unmatched = isUnmatchedDevice(device);
        const active =
          granularity === 'hourly' && !unmatched && device.on === true && device.watts !== null;
        const subtitle = unmatched
          ? t('devices.learning')
          : active && device.watts !== null
            ? t('devices.runningWatts', {
                watts: formatNumber(Math.round(device.watts), locale),
              })
            : (device.room ?? undefined);
        const primaryValue =
          rate !== null
            ? formatMoneyShort(device.periodKwh * rate, locale)
            : t('devices.stats.kwh', {
                kwh: formatNumber(device.periodKwh, locale, { maximumFractionDigits: 1 }),
              });
        const sharePct = `${Math.round(deviceShare(device, totalKwh) * 100)}%`;
        const label = [device.name, subtitle, primaryValue, sharePct].filter(Boolean).join(', ');

        return (
          <ActionRow
            key={device.id}
            testID={`device-row-${device.id}`}
            size="tall"
            leading={
              <DeviceIcon
                type={device.catalogType ?? device.type}
                state={active ? 'active' : 'idle'}
              />
            }
            title={device.name}
            subtitle={
              subtitle ? (
                <Text
                  size="sm"
                  className={active ? 'text-primary-strong font-medium' : 'text-muted-foreground'}
                >
                  {subtitle}
                </Text>
              ) : undefined
            }
            value={
              <View className="shrink-0 items-end gap-1">
                <Text size="md" className="text-foreground font-semibold tabular-nums">
                  {primaryValue}
                </Text>
                <Text size="xs" className="text-muted-foreground tabular-nums">
                  {sharePct}
                </Text>
              </View>
            }
            accessibilityLabel={label}
            trailing="chevron"
            onPress={onSelect ? () => onSelect(device) : undefined}
          />
        );
      })}
    </ListGroup>
  );
}
