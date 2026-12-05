import { View } from 'react-native';
import Svg, { Circle, Polygon, Polyline } from 'react-native-svg';
import { useCSSVariable } from 'uniwind';

import { Legend, type Tone } from '@/components/stack-bar';
import { toCssColor } from '@/lib/nav-theme';

const asColor = (token: string | number | undefined) =>
  typeof token === 'string' ? toCssColor(token) : undefined;

const legendTones: Tone[] = ['primary-strong', 'primary', 'grid', 'neutral'];

export function Donut({
  items,
  label,
}: {
  items: { key: string; label: string; value: string; amount: number }[];
  label: string;
}) {
  const colors = useCSSVariable(['--primary-strong', '--primary', '--grid', '--neutral']).map(
    asColor,
  );
  const total = items.reduce((sum, { amount }) => sum + amount, 0);
  const circumference = 2 * Math.PI * 36;

  return (
    <View className="gap-2">
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={label}
        className="items-center"
      >
        <Svg width={136} height={136} viewBox="0 0 100 100">
          {items.map(({ key, amount }, index) => {
            if (total === 0 || amount === 0) return null;
            const start = items.slice(0, index).reduce((sum, row) => sum + row.amount, 0);
            return (
              <Circle
                key={key}
                cx={50}
                cy={50}
                r={36}
                fill="none"
                stroke={colors[index % colors.length]}
                strokeWidth={16}
                strokeDasharray={[(amount / total) * circumference, circumference]}
                strokeDashoffset={(-start / total) * circumference}
                transform="rotate(-90 50 50)"
              />
            );
          })}
        </Svg>
      </View>
      <Legend
        items={items.map((item, index) => ({
          ...item,
          tone: legendTones[index % legendTones.length],
        }))}
      />
    </View>
  );
}

export function UsagePlot({
  points,
  previous,
  label,
}: {
  points: number[];
  previous?: number[];
  label: string;
}) {
  const [primary, neutral] = useCSSVariable(['--primary-strong', '--neutral']).map(asColor);
  const max = Math.max(1, ...points, ...(previous ?? []));
  const coordinates = (values: number[]) =>
    values
      .map(
        (value, index) => `${2 + (296 * index) / (values.length - 1)},${112 - (108 * value) / max}`,
      )
      .join(' ');
  const current = coordinates(points);

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label}>
      <Svg width="100%" height={112} viewBox="0 0 300 112" preserveAspectRatio="none">
        <Polygon points={`2,112 ${current} 298,112`} fill={primary} opacity={0.18} />
        {previous ? (
          <Polyline
            points={coordinates(previous)}
            fill="none"
            stroke={neutral}
            strokeWidth={2}
            strokeDasharray="5 4"
          />
        ) : null}
        <Polyline points={current} fill="none" stroke={primary} strokeWidth={2} />
      </Svg>
    </View>
  );
}
