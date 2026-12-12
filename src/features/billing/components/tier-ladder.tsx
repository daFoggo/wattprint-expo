import { Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { useCSSVariable } from 'uniwind';

import { toCssColor } from '@/lib/nav-theme';

type Tier = { index: number; fromKwh: number; toKwh: number | null; price: number };
type Props = {
  tiers: readonly Tier[];
  usedKwh: number;
  forecastKwh?: number;
  usedTier: number;
  forecastTier?: number;
  todayLabel: string;
  endLabel: string;
  accessibilityLabel: string;
};

const WIDTH = 350;
const BASE = 198;
const GAP = 4;

export function TierLadder({
  tiers,
  usedKwh,
  forecastKwh = usedKwh,
  usedTier,
  forecastTier,
  todayLabel,
  endLabel,
  accessibilityLabel,
}: Props) {
  const [muted, foreground, card, ...colors] = useCSSVariable([
    '--muted',
    '--foreground',
    '--card',
    '--primary',
    '--grid',
    '--warning',
    '--neutral',
    '--destructive',
  ]).map((token) => (typeof token === 'string' ? toCssColor(token) : undefined));

  if (tiers.length === 0) return null;

  const max = Math.max(usedKwh, forecastKwh);
  const last = tiers.find(({ toKwh }) => toKwh === null || toKwh >= max);
  const endKwh = last?.toKwh ?? Math.max(1, max * 1.1);
  const bands = tiers
    .filter(({ fromKwh }) => fromKwh < endKwh)
    .map(({ index, fromKwh, toKwh, price }) => ({
      index,
      fromKwh,
      endKwh: Math.min(toKwh ?? endKwh, endKwh),
      price,
    }));
  if (bands.length === 0) return null;
  const prices = bands.map(({ price }) => price);
  const minPrice = Math.min(...prices);
  const priceRange = Math.max(...prices) - minPrice || 1;
  const x = (kwh: number) => (kwh / endKwh) * WIDTH;
  const height = (price: number) => 36 + ((price - minPrice) / priceRange) * 124;

  const markers = [
    { key: 'today', kwh: usedKwh, tier: usedTier, label: todayLabel },
    ...(forecastTier === undefined
      ? []
      : [{ key: 'forecast', kwh: forecastKwh, tier: forecastTier, label: endLabel }]),
  ].map((marker) => {
    const kwh = Math.max(0, Math.min(marker.kwh, endKwh));
    const index = bands.findIndex(({ index }) => index === marker.tier);
    const band = bands[Math.max(0, index)];
    return {
      ...marker,
      index: Math.max(0, index),
      x: Math.min(x(band.endKwh) - GAP / 2, Math.max(x(band.fromKwh) + GAP / 2, x(kwh))),
      y: BASE - height(band.price),
    };
  });

  const labelsClose = markers.length > 1 && Math.abs(markers[0].x - markers[1].x) < 80;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <Svg width="100%" height={BASE} viewBox={`0 0 ${WIDTH} ${BASE}`} preserveAspectRatio="none">
        {bands.map(({ fromKwh, endKwh, price, index: tier }, index) => {
          const left = x(fromKwh) + (index === 0 ? 0 : GAP / 2);
          const right = x(endKwh) - (index === bands.length - 1 ? 0 : GAP / 2);
          const bandHeight = height(price);
          const width = Math.max(0, right - left);
          const usedWidth = Math.max(0, Math.min(right, x(usedKwh)) - left);
          const forecastWidth = Math.max(usedWidth, Math.min(right, x(forecastKwh)) - left);
          const color = colors[(tier - 1) % colors.length];
          const clipId = `tier-${index}`;
          return (
            <G key={fromKwh} transform={`translate(${left}, ${BASE - bandHeight})`}>
              <Defs>
                <ClipPath id={clipId}>
                  <Rect width={width} height={bandHeight + 8} rx={8} />
                </ClipPath>
              </Defs>
              <G clipPath={`url(#${clipId})`}>
                <Rect width={width} height={bandHeight} fill={muted} />
                <Rect width={forecastWidth} height={bandHeight} fill={color} opacity={0.4} />
                <Rect width={usedWidth} height={bandHeight} fill={color} />
              </G>
            </G>
          );
        })}
        {markers.map(({ key, index, x: markerX, y, label }) => {
          const isForecast = key === 'forecast';
          const labelY = isForecast && labelsClose ? 30 : 14;
          const labelX = Math.max(52, Math.min(markerX, WIDTH - 52));
          return (
            <G key={key}>
              <Line
                x1={markerX}
                x2={markerX}
                y1={labelY + 5}
                y2={y}
                stroke={foreground}
                strokeWidth={2}
                strokeDasharray={isForecast ? '4 4' : undefined}
              />
              <Circle
                testID={`tier-${key}-${index + 1}`}
                cx={markerX}
                cy={y}
                r={5}
                fill={foreground}
                stroke={card}
                strokeWidth={2}
              />
              <SvgText
                testID={`tier-${key}-label`}
                transform={`translate(${labelX}, ${labelY})`}
                fill={foreground}
                textAnchor="middle"
                fontSize={12}
                fontFamily="Geist Mono"
                fontWeight="bold"
              >
                {label}
              </SvgText>
            </G>
          );
        })}
      </Svg>
      <View className="mt-2 flex-row">
        {bands.map(({ fromKwh, endKwh }, index) => (
          <Text
            key={fromKwh}
            testID={`tier-number-${index + 1}`}
            className={`text-center font-mono text-xs ${index === markers[0].index ? 'font-bold text-foreground' : 'text-muted-foreground'}`}
            style={{ flexBasis: 0, flexGrow: endKwh - fromKwh }}
          >
            {index + 1}
          </Text>
        ))}
      </View>
    </View>
  );
}
