import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { median, shareBelow, type CohortPercentiles } from '@/features/stats/cohort';
import { formatNumber } from '@/lib/format';

export type PeerScaleProps = {
  kwh: number;
  cohort: CohortPercentiles;
  locale: string;
  yourLabel: string;
  lowLabel: string;
  typicalLabel: string;
  highLabel: string;
  accessibilityLabel: string;
};

/**
 * Percentile scale (p10..p90) with the typical p33..p66 band and a marker for the user's home.
 * Position follows `shareBelow` (p10 = 10%, p33 = 33%, p66 = 66%, p90 = 90%, clamped 0..100%).
 */
export function PeerScale({
  kwh,
  cohort,
  locale,
  yourLabel,
  lowLabel,
  typicalLabel,
  highLabel,
  accessibilityLabel,
}: PeerScaleProps) {
  const share = shareBelow(kwh, cohort);
  const positionPct = Math.round(share * 100);
  const higher = share >= 0.5;
  const fmt = (value: number) => `${formatNumber(Math.round(value), locale)} kWh`;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      className="gap-3"
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <View
            className={`size-2.5 rounded-full ${higher ? 'bg-warning' : 'bg-primary-strong'}`}
          />
          <Text size="sm" bold className="text-foreground">
            {yourLabel}
          </Text>
        </View>
        <Text size="sm" bold className="text-foreground tabular-nums">
          {fmt(kwh)}
        </Text>
      </View>

      <View className="relative h-6 justify-center">
        <View className="bg-muted h-3 w-full overflow-hidden rounded-full">
          {/* Typical band (p33..p66) */}
          <View
            testID="peer-scale-typical"
            className="bg-primary/25 absolute inset-y-0"
            style={{ left: '33%', width: '33%' }}
          />
        </View>
        {/* Median tick at 50% */}
        <View
          pointerEvents="none"
          className="bg-muted-foreground absolute h-4 w-0.5"
          style={{ left: '50%' }}
        />
        {/* Home marker dot */}
        <View
          testID="peer-scale-marker"
          pointerEvents="none"
          className={`border-card absolute -ml-2.5 size-5 rounded-full border-2 ${
            higher ? 'bg-warning' : 'bg-primary-strong'
          }`}
          style={{ left: `${positionPct}%` }}
        />
      </View>

      <View className="flex-row justify-between gap-2">
        <View className="items-start">
          <Text size="xs" className="text-muted-foreground">
            {lowLabel}
          </Text>
          <Text size="xs" bold className="text-foreground tabular-nums">
            {fmt(cohort.p10)}
          </Text>
        </View>
        <View className="items-center">
          <Text size="xs" className="text-muted-foreground">
            {typicalLabel}
          </Text>
          <Text size="xs" bold className="text-foreground tabular-nums">
            {fmt(median(cohort))}
          </Text>
        </View>
        <View className="items-end">
          <Text size="xs" className="text-muted-foreground">
            {highLabel}
          </Text>
          <Text size="xs" bold className="text-foreground tabular-nums">
            {fmt(cohort.p90)}
          </Text>
        </View>
      </View>
    </View>
  );
}
