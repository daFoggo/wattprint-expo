import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DeviceIcon } from '@/components/device-icon';
import { ListGroup, ListRow } from '@/components/list-group';
import { Text } from '@/components/ui/text';
import { deviceShare, isUnmatchedDevice } from '@/features/devices/pricing';
import type { Device } from '@/features/devices/schemas';
import { formatMoneyShort, formatNumber } from '@/lib/format';

export function DeviceList({
  devices,
  totalKwh,
  daily,
  rate,
  onSelect,
}: {
  devices: readonly Device[];
  totalKwh: number;
  daily: boolean;
  rate: number | null;
  onSelect?: (device: Device) => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;

  return (
    <ListGroup>
      {devices.map((device) => {
        const unmatched = isUnmatchedDevice(device);
        const active = !daily && !unmatched && device.on === true && device.watts !== null;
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
          <ListRow
            key={device.id}
            testID={`device-row-${device.id}`}
            size="tall"
            leading={<DeviceIcon type={device.catalogType ?? device.type} on={active} />}
            title={device.name}
            subtitle={subtitle}
            subtitleTone={active ? 'primary' : 'default'}
            value={
              <View className="shrink-0 items-end gap-0.5">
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
