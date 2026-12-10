import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { deviceTipKey } from '@/features/devices/pricing';
import type { DeviceForecastAdvice } from '@/features/devices/schemas';
import { formatMoneyShort, formatNumber } from '@/lib/format';

export type DeviceTipCardProps = {
  catalogType: string;
  fallbackTip: string | null;
  children?: ReactNode;
  advice?: readonly DeviceForecastAdvice[];
};

export function adviceLabel(
  item: DeviceForecastAdvice,
  locale: string,
  t: ReturnType<typeof useTranslation>['t'],
): string {
  const num = (key: string) =>
    formatNumber(item.params[key] ?? 0, locale, { maximumFractionDigits: 1 });
  switch (item.key) {
    case 'fewer_runs':
      return t('devices.advice.fewer_runs', {
        runs: num('runs_per_week'),
        kwh: num('kwh_per_run'),
      });
    case 'heater_setpoint':
      return t('devices.advice.heater_setpoint', {
        degrees: num('degrees'),
        setpoint: num('setpoint'),
      });
    case 'heater_earlier_off':
      return t('devices.advice.heater_earlier_off', { hours: num('hours') });
    case 'kettle_fill':
      return t('devices.advice.kettle_fill', { share: num('share') });
    case 'fridge_check':
      return t('devices.advice.fridge_check');
  }
}

export function DeviceTipCard({
  catalogType,
  fallbackTip,
  advice = [],
  children,
}: DeviceTipCardProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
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
