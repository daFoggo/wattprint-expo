import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BarChart } from '@/components/charts/bar-chart';
import { EmptyState } from '@/components/states/empty-state';
import { Card } from '@/components/ui/card';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { buildDeviceDailyBars } from '@/features/devices/forecast-math';
import { formatVnDayLabel } from '@/lib/format';
import type { DeviceDetail, DeviceForecastDay } from '@/features/devices/schemas';
import { useLocale } from '@/i18n/use-locale';
export function DeviceDailyChart({
  device,
  forecastDays,
}: {
  device: DeviceDetail;
  forecastDays?: readonly DeviceForecastDay[];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { bars, actualCount, projectedCount, firstActualDate, lastActualDate, lastForecastDate } =
    buildDeviceDailyBars(device.days, forecastDays);

  const dailyChartAccessibility =
    projectedCount > 0
      ? t('devices.dailyChart.accessibilityWithForecast', {
          name: device.name,
          days: actualCount,
          forecast: projectedCount,
        })
      : t('devices.dailyChart.accessibility', { name: device.name, days: actualCount });

  return (
    <Card>
      <View className="gap-1">
        <Heading size="md" accessibilityRole="header">
          {t('devices.dailyChart.title')}
        </Heading>
        <Text size="xs" className="text-muted-foreground">
          {projectedCount > 0
            ? t('devices.dailyChart.withForecast')
            : t('devices.dailyChart.actualOnly')}
        </Text>
      </View>
      {bars.length > 0 ? (
        <>
          <BarChart variant="actual" bars={bars} accessibilityLabel={dailyChartAccessibility} />
          <View className="flex-row justify-between gap-2">
            {firstActualDate ? (
              <Text size="xs" className="text-muted-foreground tabular-nums">
                {formatVnDayLabel(firstActualDate, locale)}
              </Text>
            ) : null}
            {lastActualDate && projectedCount > 0 ? (
              <Text size="xs" className="text-muted-foreground">
                {formatVnDayLabel(lastActualDate, locale)}
              </Text>
            ) : null}
            {projectedCount > 0 && lastForecastDate ? (
              <Text size="xs" className="text-primary-strong tabular-nums">
                {formatVnDayLabel(lastForecastDate, locale)}
              </Text>
            ) : lastActualDate ? (
              <Text size="xs" className="text-muted-foreground tabular-nums">
                {formatVnDayLabel(lastActualDate, locale)}
              </Text>
            ) : null}
          </View>
        </>
      ) : (
        <EmptyState className="flex-none p-2" title={t('devices.dailyChart.empty')} />
      )}
    </Card>
  );
}
