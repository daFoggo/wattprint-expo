import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DeviceIcon } from '@/components/device-icon';
import { ChevronRightIcon, Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import type { Device } from '@/features/devices/schemas';
import { formatNumber } from '@/lib/format';

import { buildDeviceMix } from './device-mix-data';

/** Today's devices, biggest first; the fill behind each row is its size against the biggest. */
export function DeviceMix({ devices }: { devices: Device[] }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;

  const today = buildDeviceMix(devices, 'today');
  // Early in the day nothing has run yet: show the week instead of an empty list.
  const week = today.slices.length ? null : buildDeviceMix(devices, 'week');
  const slices = [...(week ?? today).slices].sort((a, b) => b.value - a.value);

  if (!slices.length) {
    return (
      <Text size="md" className="text-muted-foreground text-center">
        {t('now.noDevices')}
      </Text>
    );
  }

  return (
    <View className="gap-2">
      {slices.map((slice) => {
        const name = slice.id === 'rest' ? t('now.mix.rest') : slice.label;
        const kwh = formatNumber(slice.value, locale, {
          maximumFractionDigits: slice.value < 0.1 ? 2 : 1,
        });
        const device = devices.find((d) => d.id === slice.id);
        return (
          <Pressable
            key={slice.id}
            disabled={!device}
            accessibilityRole={device ? 'button' : undefined}
            accessibilityLabel={`${name}, ${t('plan.kwh', { kwh })}`}
            onPress={() => router.push({ pathname: '/devices/[id]', params: { id: slice.id } })}
            className="min-h-12 flex-row items-center gap-2"
          >
            <DeviceIcon type={slice.type} on={device?.on ?? false} />
            {/* The share fill stays off the icon tile, so the two colours never mix. */}
            <View className="bg-card h-12 flex-1 flex-row items-center gap-3 overflow-hidden rounded-2xl px-3">
              <View
                className="bg-primary/20 absolute inset-y-0 left-0"
                style={{ width: `${(slice.value / slices[0]!.value) * 100}%` }}
              />
              <Text size="md" numberOfLines={1} className="text-foreground flex-1">
                {name}
              </Text>
              <Text size="md" bold className="text-foreground tabular-nums">
                {t('plan.kwh', { kwh })}
              </Text>
            </View>
          </Pressable>
        );
      })}
      <View className="flex-row items-center justify-between">
        {/* Only the stand-in period needs naming: otherwise these are today's, like the headline. */}
        <Text size="sm" className="text-muted-foreground">
          {week ? t('now.mix.week') : ''}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/stats')}
          className="min-h-12 flex-row items-center gap-1 pl-4"
        >
          <Text size="md" bold className="text-primary-strong">
            {t('now.mix.stats')}
          </Text>
          <Icon as={ChevronRightIcon} size="md" className="text-primary-strong" />
        </Pressable>
      </View>
    </View>
  );
}
