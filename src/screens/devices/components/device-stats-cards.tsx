import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { annualDeviceCost } from '@/features/devices/device-helpers';
import { formatCurrency, formatNumber } from '@/lib/format';
import type { DeviceDetail } from '@/features/devices/schemas';
import { useLocale } from '@/i18n/use-locale';
export function DeviceStatsCards({
  device,
  granularity,
  price,
  updatedAt,
}: {
  device: DeviceDetail;
  granularity: 'daily' | 'hourly';
  price: number | null;
  updatedAt: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const daily = granularity === 'daily';
  const rate = price;
  const periodMoney = rate !== null ? formatCurrency(device.periodKwh * rate, locale, 'VND') : null;
  const periodKwhText = t('devices.stats.kwh', {
    kwh: formatNumber(device.periodKwh, locale, { maximumFractionDigits: 1 }),
  });

  return (
    <View className="flex-row gap-3">
      {!daily ? (
        <Card size="sm" className="flex-1">
          <Text size="xs" className="text-muted-foreground">
            {t('devices.stats.avgOn')}
          </Text>
          <Text size="xl" bold className="text-foreground tabular-nums">
            {`${formatNumber(Math.round(device.avgOnW), locale)} W`}
          </Text>
          <Text size="xs" className="text-muted-foreground tabular-nums">
            {device.typicalW !== null
              ? t('devices.stats.typical', {
                  watts: formatNumber(Math.round(device.typicalW), locale),
                })
              : t('devices.stats.peak', {
                  watts: formatNumber(Math.round(device.peakW), locale),
                })}
          </Text>
        </Card>
      ) : null}

      <Card size="sm" className="flex-1">
        <Text size="xs" className="text-muted-foreground">
          {t('devices.stats.period')}
        </Text>
        <Text size="xl" bold className="text-foreground tabular-nums">
          {periodMoney ?? periodKwhText}
        </Text>
        <Text size="xs" className="text-muted-foreground tabular-nums">
          {periodMoney
            ? `${t('devices.stats.homeShare', { pct: Math.round(device.homeShare * 100) })} · ${periodKwhText}`
            : t('devices.stats.homeShare', { pct: Math.round(device.homeShare * 100) })}
        </Text>
        {rate !== null ? (
          <Text size="xs" className="text-muted-foreground tabular-nums">
            {t('devices.stats.annual', {
              amount: formatCurrency(
                annualDeviceCost(device.periodKwh, rate, updatedAt),
                locale,
                'VND',
              ),
            })}
          </Text>
        ) : null}
      </Card>
    </View>
  );
}
