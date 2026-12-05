import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DeviceIcon } from '@/components/device-icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { formatMoneyShort, formatNumber } from '@/lib/format';

import type { Device } from '@/features/devices/schemas';

export function DeviceRow({
  device,
  cost,
  share,
  largestShare,
}: {
  device: Device;
  cost: number;
  share: number;
  largestShare: number;
}) {
  const { t, i18n } = useTranslation();
  const liveWatts = device.on ? device.watts : null;
  const subtitle =
    liveWatts !== null
      ? t('devices.watts', { value: formatNumber(liveWatts, i18n.language) })
      : device.type === 'unknown'
        ? t('devices.smallDevices')
        : device.room;
  const estimated = device.confidence === 'low';
  const money = formatMoneyShort(cost, i18n.language);
  const percent = formatNumber(share, i18n.language, { style: 'percent' });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('devices.rowLabel', {
        name: device.name,
        subtitle: subtitle ?? '',
        cost: estimated ? t('devices.estimated', { money }) : money,
        percent,
      })}
      onPress={() => router.push({ pathname: '/devices/[id]', params: { id: device.id } })}
      className="bg-card min-h-12 flex-row items-center gap-3 rounded-3xl px-3 py-2"
    >
      <DeviceIcon type={device.type} />
      <View className="flex-1 gap-1">
        <View className="flex-row justify-between gap-3">
          <View className="flex-1">
            <Text bold>{device.name}</Text>
            {subtitle ? (
              <View className="flex-row items-center gap-1.5">
                {liveWatts !== null ? (
                  <View className="bg-primary-strong size-2 rounded-full" />
                ) : null}
                <Text size="sm" className="text-muted-foreground shrink">
                  {subtitle}
                </Text>
              </View>
            ) : null}
          </View>
          <View className="items-end">
            <Text bold>{estimated ? `≈${money}` : money}</Text>
            <Text size="sm" className="text-muted-foreground">
              {percent}
            </Text>
          </View>
        </View>
        <View className="bg-muted h-1 rounded-full">
          {largestShare > 0 && share > 0 ? (
            <View
              testID="device-share"
              className={`h-full ${
                estimated
                  ? 'border-primary-strong border-2 border-dashed'
                  : device.type === 'unknown'
                    ? 'bg-neutral rounded-full'
                    : 'bg-primary-strong rounded-full'
              }`}
              style={{ width: `${(share / largestShare) * 100}%` }}
            />
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
