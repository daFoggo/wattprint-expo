import { useMappingHelper } from '@shopify/flash-list';
import { View, type ViewStyle } from 'react-native';

import { Text } from '@/components/ui/text';

export type ChartRangeBand = {
  /** Normalized start position in [0, 1]. */
  start: number;
  /** Normalized end position in [0, 1]. */
  end: number;
  /** Short label rendered near the band (e.g. "Away" / "Vắng nhà"). */
  label?: string;
};

type RangeBandsProps = {
  bands?: readonly ChartRangeBand[];
  /** `fill` draws behind chart geometry; `label` draws crisp text above it. */
  layer: 'fill' | 'label';
  /** Optional inset style to align with plot bounds (e.g. LineChart domainPadding). */
  insetStyle?: ViewStyle;
};

const MIN_LABEL_GAP = 0.25;
const RIGHT_ALIGN_THRESHOLD = 0.65;

// Rounded so float noise (20.000000000000007%) never reaches layout.
const pct = (value: number) => `${Math.round(value * 1e6) / 1e4}%`;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function selectLabeledBands(bands: readonly { start: number; end: number; label?: string }[]) {
  const out: { start: number; end: number; label: string }[] = [];
  let lastStart = -Infinity;
  for (const band of bands) {
    if (!band.label || band.start - lastStart < MIN_LABEL_GAP) continue;
    lastStart = band.start;
    out.push({ start: band.start, end: band.end, label: band.label });
  }
  return out;
}

export function RangeBands({ bands, layer, insetStyle }: RangeBandsProps) {
  const { getMappingKey } = useMappingHelper();
  if (!bands || bands.length === 0) return null;

  const normalized = bands
    .filter((b) => Number.isFinite(b.start) && Number.isFinite(b.end) && b.end > b.start)
    .map((b) => ({ start: clamp01(b.start), end: clamp01(b.end), label: b.label }))
    .filter((b) => b.end > b.start);

  if (normalized.length === 0) return null;

  if (layer === 'fill') {
    return (
      <View pointerEvents="none" className="absolute inset-0 overflow-hidden" style={insetStyle}>
        {normalized.map((band, index) => (
          <View
            key={getMappingKey(`${band.start}-${band.end}`, index)}
            testID="chart-range-band"
            className="bg-muted absolute inset-y-0 rounded-md"
            style={{
              left: pct(band.start),
              width: pct(band.end - band.start),
              minWidth: 4,
            }}
          />
        ))}
      </View>
    );
  }

  const labeled = selectLabeledBands(normalized);

  if (labeled.length === 0) return null;

  return (
    <View pointerEvents="none" className="absolute inset-0" style={insetStyle}>
      {labeled.map((band, index) => {
        const alignRight = band.start > RIGHT_ALIGN_THRESHOLD;
        return (
          <View
            key={getMappingKey(`label-${band.start}-${band.end}`, index)}
            testID="chart-range-band-label"
            className="bg-muted/90 absolute top-1 rounded-sm px-1"
            style={alignRight ? { right: pct(1 - band.end) } : { left: pct(band.start) }}
          >
            <Text size="2xs" numberOfLines={1} className="text-muted-foreground font-medium">
              {band.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
