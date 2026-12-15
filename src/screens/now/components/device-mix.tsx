import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Bone, Skeleton } from '@/components/states/skeleton';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import type { Device } from '@/features/devices/schemas';
import { formatNumber } from '@/lib/format';
import { buildDeviceMixTiles } from '@/screens/now/device-mix-data';
import { useLocale } from '@/i18n/use-locale';

// Only the largest is solid; the others are light enough for dark text in both themes.
const TONES = [
  { box: 'bg-primary-strong', text: 'text-primary-foreground' },
  { box: 'bg-primary/30', text: 'text-foreground' },
  { box: 'bg-primary/20', text: 'text-foreground' },
  { box: 'bg-primary/10', text: 'text-foreground' },
  { box: 'bg-muted', text: 'text-foreground' },
];

/** The mix while the devices load: the same box, cut into a large tile and two smaller ones. */
export function DeviceMixSkeleton() {
  return (
    <Skeleton className="-m-1 h-64 flex-row">
      <View className="flex-[3] p-1">
        <Bone className="h-full rounded-2xl" />
      </View>
      <View className="flex-[2]">
        <View className="flex-[3] p-1">
          <Bone className="h-full rounded-2xl" />
        </View>
        <View className="flex-[2] p-1">
          <Bone className="h-full rounded-2xl" />
        </View>
      </View>
    </Skeleton>
  );
}

/**
 * Today's devices as tiles as big as their share. Plain views placed in percent: no drawing
 * library, no measuring, nothing per frame.
 */
export function DeviceMix({ devices }: { devices: Device[] }) {
  const { t } = useTranslation();
  const locale = useLocale();

  const { tiles, total, week } = buildDeviceMixTiles(devices);

  if (!tiles.length) {
    return (
      <Text size="md" className="text-muted-foreground text-center">
        {t('now.noDevices')}
      </Text>
    );
  }

  return (
    <View className="gap-2">
      <View className="-m-1 h-64">
        {tiles.map(({ id, name: label, value, rect }, i) => {
          const kwh = formatNumber(value, locale, {
            maximumFractionDigits: value < 0.1 ? 2 : 1,
          });
          const share = formatNumber(value / total, locale, {
            style: 'percent',
            maximumFractionDigits: 0,
          });
          const { x, y, width, height } = rect;
          const name = id === 'rest' ? t('now.mix.rest') : label;
          // A short tile drops the energy line and tightens up.
          const tall = height >= 40;
          const tone = TONES[Math.min(i, TONES.length - 1)]!;
          const opens = id !== 'rest';
          return (
            <View
              key={id}
              className="absolute p-1"
              style={{ left: `${x}%`, top: `${y}%`, width: `${width}%`, height: `${height}%` }}
            >
              <Pressable
                accessibilityRole={opens ? 'button' : 'text'}
                accessibilityLabel={`${name}, ${share}, ${t('plan.kwh', { kwh })}`}
                onPress={
                  opens
                    ? () => router.push({ pathname: '/devices/[id]', params: { id } })
                    : undefined
                }
                className={`flex-1 justify-end overflow-hidden rounded-2xl px-3 ${tall ? 'py-3' : 'py-1'} ${tone.box}`}
              >
                <Text
                  size={tall ? '2xl' : 'md'}
                  bold
                  numberOfLines={1}
                  className={`tabular-nums ${tone.text}`}
                >
                  {share}
                </Text>
                <Text size={tall ? 'sm' : 'xs'} numberOfLines={1} className={tone.text}>
                  {name}
                </Text>
                {tall ? (
                  <Text size="xs" numberOfLines={1} className={`tabular-nums ${tone.text}`}>
                    {t('plan.kwh', { kwh })}
                  </Text>
                ) : null}
              </Pressable>
            </View>
          );
        })}
      </View>
      {/* Only the stand-in period needs naming: otherwise these are today's, like the headline. */}
      {week ? (
        <Text size="sm" className="text-muted-foreground px-2">
          {t('now.mix.week')}
        </Text>
      ) : null}
    </View>
  );
}
