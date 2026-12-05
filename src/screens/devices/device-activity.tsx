import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Area, CartesianChart } from 'victory-native';

import { EyebrowCard } from '@/components/eyebrow-card';
import { Text } from '@/components/ui/text';
import type { DeviceDetail } from '@/features/devices/schemas';
import { useChartBarColor } from '@/features/energy/hooks/use-chart-bar-color';
import { formatNumber } from '@/lib/format';

export function DeviceActivity({ power24h, cycles }: Pick<DeviceDetail, 'power24h' | 'cycles'>) {
  const { t, i18n } = useTranslation();
  const color = useChartBarColor();
  const time = new Intl.DateTimeFormat(i18n.language, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh',
  });
  const data = power24h.map(({ at, watts }) => ({ at: Date.parse(at), watts }));

  return (
    <>
      <EyebrowCard eyebrow={t('devices.power')}>
        {data.length > 0 && color ? (
          <>
            <View
              accessible
              accessibilityRole="image"
              accessibilityLabel={t('devices.powerChart')}
              className="h-32"
            >
              <CartesianChart data={data} xKey="at" yKeys={['watts']} domain={{ y: [0] }}>
                {({ points, chartBounds }) => (
                  <Area
                    points={points.watts}
                    y0={chartBounds.bottom}
                    color={color}
                    curveType="step"
                  />
                )}
              </CartesianChart>
            </View>
            <View className="flex-row justify-between">
              <Text size="xs">{time.format(data[0].at)}</Text>
              <Text size="xs">{time.format(data[data.length - 1].at)}</Text>
            </View>
          </>
        ) : (
          <Text size="sm" className="text-muted-foreground">
            {t('devices.noPower')}
          </Text>
        )}
      </EyebrowCard>
      <EyebrowCard eyebrow={t('devices.cycles')}>
        {cycles.length > 0 ? (
          cycles.map(({ start, end, wh }) => {
            const minutes = Math.round((Date.parse(end) - Date.parse(start)) / 60_000);
            return (
              <View key={start} className="flex-row flex-wrap justify-between gap-2">
                <Text>{time.format(new Date(start))}</Text>
                <Text className="text-muted-foreground">
                  {t('devices.minutes', { value: formatNumber(minutes, i18n.language) })}
                </Text>
                <Text bold>{t('devices.wh', { value: formatNumber(wh, i18n.language) })}</Text>
              </View>
            );
          })
        ) : (
          <Text size="sm" className="text-muted-foreground">
            {t('devices.noCycles')}
          </Text>
        )}
      </EyebrowCard>
    </>
  );
}
