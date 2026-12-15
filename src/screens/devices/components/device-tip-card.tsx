import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { adviceLabel } from '@/features/devices/advice';
import { Card } from '@/components/ui/card';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { deviceTipKey } from '@/features/devices/device-helpers';
import type { DeviceForecastAdvice } from '@/features/devices/schemas';
import { formatMoneyShort, formatNumber } from '@/lib/format';
import { useLocale } from '@/i18n/use-locale';

export type DeviceTipCardProps = {
  catalogType: string;
  fallbackTip: string | null;
  children?: ReactNode;
  advice?: readonly DeviceForecastAdvice[];
};

export function DeviceTipCard({
  catalogType,
  fallbackTip,
  advice = [],
  children,
}: DeviceTipCardProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const tipKey = deviceTipKey(catalogType);
  const tipText = tipKey ? t(`devices.tips.${tipKey}`) : fallbackTip;

  if (!tipText && advice.length === 0) return null;

  return (
    <Card>
      <Heading size="md" accessibilityRole="header">
        {t('devices.advice.title')}
      </Heading>
      {tipText ? (
        <View className="bg-muted rounded-2xl p-3">
          <Text size="sm" className="text-foreground">
            {tipText}
          </Text>
        </View>
      ) : null}
      {advice.length > 0 ? (
        <View className="gap-2">
          {advice.map((item) => {
            const saves = t('devices.advice.saves', {
              amount: formatMoneyShort(item.savedAmount, locale),
              kwh: formatNumber(item.savedKwh, locale, { maximumFractionDigits: 1 }),
            });
            const tierNote =
              item.avoidsTier !== null
                ? ` · ${t('devices.advice.avoidsTier', { tier: item.avoidsTier })}`
                : '';
            return (
              <View key={item.key} className="bg-muted gap-1 rounded-2xl p-3">
                <Text size="sm" className="text-foreground font-medium">
                  {adviceLabel(item, locale, t)}
                </Text>
                <Text size="xs" className="text-muted-foreground tabular-nums">
                  {`${saves}${tierNote}`}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}
      {children}
    </Card>
  );
}
