import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import { DeviceIcon } from '@/components/device-icon';
import { EyebrowCard } from '@/components/eyebrow-card';
import { SegmentedControl } from '@/components/segmented-control';
import { Text } from '@/components/ui/text';
import type { Device } from '@/features/devices/schemas';
import { formatNumber } from '@/lib/format';
import { toCssColor } from '@/lib/nav-theme';

import { buildDeviceMix } from './device-mix-data';

// Bubble area follows the share; the floor keeps a small slice touchable.
const MAX_BUBBLE = 150;
const MIN_BUBBLE = 56;

// Touching a bubble puts it in the headline; toggling a row recomputes the visible shares.
export function DeviceMix({ devices }: { devices: Device[] }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const [view, setView] = useState<'today' | 'week'>('week');
  const [hidden, setHidden] = useState<string[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const colors = useCSSVariable([
    '--primary-strong',
    '--primary',
    '--grid',
    '--warning',
    '--destructive',
    '--neutral',
  ]).map((value) => (typeof value === 'string' ? toCssColor(value) : undefined));

  const { unmatched, confidence, slices: ranked } = buildDeviceMix(devices, view);
  const slices = ranked.map((slice, i) => ({
    ...slice,
    label: slice.id === 'rest' ? t('now.mix.rest') : slice.label,
    color: colors[i],
  }));
  const shownTotal = slices.reduce((sum, s) => sum + (hidden.includes(s.id) ? 0 : s.value), 0);
  const shares = slices.map((s) =>
    hidden.includes(s.id) || !shownTotal ? 0 : s.value / shownTotal,
  );
  const current = slices.find((s) => s.id === active && !hidden.includes(s.id));
  const number = (value: number) =>
    t('plan.kwh', { kwh: formatNumber(value, locale, { maximumFractionDigits: 1 }) });
  const percent = (value: number) =>
    formatNumber(value, locale, { style: 'percent', maximumFractionDigits: 0 });

  function toggle(id: string) {
    const shown = slices.filter((s) => !hidden.includes(s.id)).length;
    // The last slice stays: an empty ring says nothing.
    if (hidden.includes(id)) setHidden(hidden.filter((x) => x !== id));
    else if (shown > 1) setHidden([...hidden, id]);
  }

  return (
    <EyebrowCard eyebrow={t('now.mix.title')} href="/stats">
      {slices.length ? (
        <Text size="sm" className="text-muted-foreground">
          {`${t(`now.mix.confidence.${confidence}`)} · ${t('now.mix.unmatched', { percent: percent(unmatched) })}`}
        </Text>
      ) : (
        <Text size="lg" bold>
          {t('now.noDevices')}
        </Text>
      )}
      <SegmentedControl
        value={view}
        onChange={(next) => {
          setView(next);
          setActive(null);
          setHidden([]);
        }}
        options={[
          { value: 'today', label: t('now.mix.today') },
          { value: 'week', label: t('now.mix.week') },
        ]}
      />
      {slices.length ? (
        <>
          <Text testID="mix-headline" size="2xl" bold className="text-center tabular-nums">
            {current
              ? `${percent(current.value / shownTotal)} · ${current.label}`
              : number(shownTotal)}
          </Text>
          <View className="flex-row flex-wrap items-center justify-center gap-2">
            {slices.map((slice, i) => {
              const share = shares[i]!;
              // Under 1% would read "0%"; its row below still shows it.
              if (share < 0.01) return null;
              const size = Math.max(MIN_BUBBLE, Math.round(MAX_BUBBLE * Math.sqrt(share)));
              return (
                <Pressable
                  key={slice.id}
                  testID={`bubble-${slice.id}`}
                  // The rows below are the accessible way to the same numbers.
                  accessible={false}
                  onPress={() => setActive(slice.id === active ? null : slice.id)}
                  className={`items-center justify-center overflow-hidden rounded-full ${
                    current && current.id !== slice.id ? 'opacity-40' : ''
                  }`}
                  style={{ width: size, height: size }}
                >
                  <View
                    className="absolute inset-0 opacity-25"
                    style={{ backgroundColor: slice.color }}
                  />
                  <Text size="md" bold className="tabular-nums">
                    {percent(share)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View>
            {slices.map((slice) => {
              const off = hidden.includes(slice.id);
              const estimate = slice.confidence
                ? t(`now.mix.confidence.${slice.confidence}`)
                : null;
              return (
                <Pressable
                  key={slice.id}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: !off }}
                  accessibilityLabel={[slice.label, number(slice.value), estimate]
                    .filter(Boolean)
                    .join(', ')}
                  onPress={() => toggle(slice.id)}
                  className={`min-h-12 flex-row items-center gap-3 ${off ? 'opacity-40' : ''}`}
                >
                  <DeviceIcon type={slice.type} size="sm" color={slice.color} />
                  <View className="flex-1">
                    <Text size="sm" bold numberOfLines={1}>
                      {slice.label}
                    </Text>
                    {estimate ? (
                      <Text size="xs" className="text-muted-foreground">
                        {estimate}
                      </Text>
                    ) : null}
                  </View>
                  <Text size="sm" className="font-mono">
                    {number(slice.value)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </>
      ) : null}
    </EyebrowCard>
  );
}
