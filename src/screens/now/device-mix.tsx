import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Pressable, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useCSSVariable } from 'uniwind';

import { DeviceIcon } from '@/components/device-icon';
import { EyebrowCard } from '@/components/eyebrow-card';
import { SegmentedControl } from '@/components/segmented-control';
import { Text } from '@/components/ui/text';
import type { Device } from '@/features/devices/schemas';
import { formatNumber } from '@/lib/format';
import { toCssColor } from '@/lib/nav-theme';

import { buildDeviceMix } from './device-mix-data';
import { sliceAt } from './donut';

const SIZE = 200;
const STROKE = 22;
const GROW = 6;
const GAP = 3;
const R = SIZE / 2 - (STROKE + GROW) / 2;
const LENGTH = 2 * Math.PI * R;
const DRAW_MS = 700;

// The ring draws round once when it first shows, unless the system asks for less motion.
function useDrawIn() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let request = 0;
    let stopped = false;
    let first: number | undefined;
    const tick = (now: number) => {
      first ??= now;
      const t = Math.min(1, (now - first) / DRAW_MS);
      setProgress(1 - (1 - t) ** 3);
      if (t < 1) request = requestAnimationFrame(tick);
    };
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (stopped) return;
      if (reduce) setProgress(1);
      else request = requestAnimationFrame(tick);
    });
    return () => {
      stopped = true;
      cancelAnimationFrame(request);
    };
  }, []);
  return progress;
}

// Touching a slice puts it in the centre; toggling a row recomputes the visible shares.
export function DeviceMix({ devices }: { devices: Device[] }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const [view, setView] = useState<'today' | 'week'>('week');
  const [hidden, setHidden] = useState<string[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const progress = useDrawIn();
  const colors = useCSSVariable([
    '--primary-strong',
    '--primary',
    '--grid',
    '--warning',
    '--destructive',
    '--neutral',
  ]).map((value) => (typeof value === 'string' ? toCssColor(value) : undefined));

  const track = useCSSVariable('--muted');
  const trackColor = typeof track === 'string' ? toCssColor(track) : undefined;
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

  const before = shares.map((_, i) => shares.slice(0, i).reduce((sum, v) => sum + v, 0));

  return (
    <EyebrowCard eyebrow={t('now.mix.title')} href="/stats">
      {slices.length ? (
        <View className="gap-1">
          <Text size="sm" bold>
            {t(`now.mix.confidence.${confidence}`)}
          </Text>
          <Text size="sm" className="text-muted-foreground">
            {t('now.mix.unmatched', { percent: percent(unmatched) })}
          </Text>
        </View>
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
          <Pressable
            testID="donut"
            accessible={false}
            className="self-center py-2"
            onPress={(event) => {
              const { locationX, locationY } = event.nativeEvent;
              const index = sliceAt(locationX, locationY - 8, SIZE, shares);
              const id = index === null ? null : (slices[index]?.id ?? null);
              setActive(id === active ? null : id);
            }}
          >
            <View pointerEvents="none" style={{ width: SIZE, height: SIZE }}>
              <Svg width={SIZE} height={SIZE}>
                <Circle
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={R}
                  fill="none"
                  stroke={trackColor}
                  strokeWidth={STROKE}
                />
                {slices.map((slice, i) => {
                  const length = shares[i]! * LENGTH * progress;
                  if (length <= 0) return null;
                  const gap = shares[i]! < 1 ? Math.min(GAP, length / 2) : 0;
                  return (
                    <Circle
                      key={slice.id}
                      cx={SIZE / 2}
                      cy={SIZE / 2}
                      r={R}
                      fill="none"
                      stroke={slice.color}
                      strokeWidth={current?.id === slice.id ? STROKE + GROW : STROKE}
                      strokeDasharray={`${length - gap} ${LENGTH}`}
                      strokeDashoffset={-before[i]! * LENGTH * progress}
                      transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
                      opacity={current && current.id !== slice.id ? 0.3 : 1}
                    />
                  );
                })}
              </Svg>
              <View className="absolute inset-0 items-center justify-center px-8">
                <Text size="2xl" bold className="font-mono">
                  {current ? percent(current.value / shownTotal) : number(shownTotal)}
                </Text>
                {current ? (
                  <Text size="xs" numberOfLines={1} className="text-muted-foreground">
                    {current.label}
                  </Text>
                ) : null}
              </View>
            </View>
          </Pressable>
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
