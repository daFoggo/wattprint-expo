import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SectionLabel } from '@/components/shared/section-label';
import { DeviceIcon } from '@/components/shared/device-icon';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { SheetHeader } from '@/components/shared/sheet-header';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
  ActionsheetScrollView,
} from '@/components/ui/actionsheet';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { versusUsual, weekTotals } from '@/features/billing/forecast';
import type { DeviceForecast } from '@/features/billing/schemas';
import { formatCurrency, formatNumber, formatVnDayLabel } from '@/lib/format';

import { formatSignedCurrency } from '@/screens/money/format-helpers';

type DeviceForecastSheetProps = {
  device: DeviceForecast | null;
  periodEnd: string;
  onClose: () => void;
};

const CONFIDENCE_VARIANT = {
  high: 'success',
  medium: 'warning',
  low: 'secondary',
} as const;

export function DeviceForecastSheet({ device, periodEnd, onClose }: DeviceForecastSheetProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;

  if (!device) return null;

  const week = weekTotals(device.nextDays);
  const explain = device.explain;
  const vs =
    explain && (device.method === 'weekday' || explain.explainable) ? versusUsual(explain) : null;
  const vsText = vs
    ? vs.dir === 'up'
      ? t('money.deviceVersusUp', { pct: vs.pct })
      : vs.dir === 'down'
        ? t('money.deviceVersusDown', { pct: vs.pct })
        : t('money.deviceVersusSame')
    : null;

  return (
    <Actionsheet isOpen onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent accessibilityLabel={device.name} className="pb-4">
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <View className="w-full">
          <SheetHeader title={device.name} closeLabel={t('money.close')} onClose={onClose} />
        </View>
        <ActionsheetScrollView className="w-full" contentContainerClassName="gap-4 px-4 pb-6">
          <Card size="sm">
            <View className="flex-row items-center gap-3">
              <DeviceIcon type={device.type} />
              <View className="min-w-0 flex-1 gap-1">
                <Text size="md" className="text-foreground font-semibold tabular-nums">
                  {t('money.deviceToEnd', {
                    date: formatVnDayLabel(periodEnd, locale),
                    money: formatCurrency(device.amount, locale, 'VND'),
                    kwh: formatNumber(device.kwh, locale, { maximumFractionDigits: 1 }),
                  })}
                </Text>
                <Text size="xs" className="text-muted-foreground tabular-nums">
                  {t('money.deviceNextWeek', {
                    kwh: formatNumber(week.kwh, locale, { maximumFractionDigits: 1 }),
                    money: formatCurrency(week.amount, locale, 'VND'),
                  })}
                </Text>
              </View>
            </View>
            <View className="flex-row flex-wrap items-center gap-2">
              <Badge variant={CONFIDENCE_VARIANT[device.confidence]}>
                <BadgeText>{t(`money.confidence.${device.confidence}`)}</BadgeText>
              </Badge>
              {vsText ? (
                <Badge variant="secondary">
                  <BadgeText>{vsText}</BadgeText>
                </Badge>
              ) : null}
              {device.simulated ? (
                <Badge variant="warning">
                  <BadgeText>{t('money.simulated')}</BadgeText>
                </Badge>
              ) : null}
            </View>
          </Card>

          {device.nextDays.length > 0 ? (
            <ListGroup>
              {device.nextDays.map((day) => {
                const label = formatVnDayLabel(day.date, locale, {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'numeric',
                });
                const rangeText =
                  day.kwhP10 !== null && day.kwhP90 !== null
                    ? t('money.deviceRange', {
                        low: formatNumber(day.kwhP10, locale, { maximumFractionDigits: 1 }),
                        high: formatNumber(day.kwhP90, locale, { maximumFractionDigits: 1 }),
                      })
                    : undefined;
                return (
                  <ListRow
                    key={day.date}
                    title={label}
                    subtitle={rangeText}
                    value={
                      day.kwh === null ? (
                        <Text size="sm" className="text-muted-foreground text-right">
                          {t('money.deviceDayNoData')}
                        </Text>
                      ) : (
                        <View className="items-end">
                          <Text size="sm" className="text-foreground font-semibold tabular-nums">
                            {t('money.kwhValue', {
                              kwh: formatNumber(day.kwh, locale, { maximumFractionDigits: 1 }),
                            })}
                          </Text>
                          {day.amount !== null ? (
                            <Text size="xs" className="text-muted-foreground tabular-nums">
                              {`~${formatCurrency(day.amount, locale, 'VND')}`}
                            </Text>
                          ) : null}
                        </View>
                      )
                    }
                  />
                );
              })}
            </ListGroup>
          ) : null}

          {explain ? (
            <View className="gap-2">
              <SectionLabel>{t('money.deviceWhy')}</SectionLabel>
              {device.method === 'model' && !explain.explainable ? (
                <Text size="sm" className="text-muted-foreground px-2">
                  {t('money.deviceUnfit')}
                </Text>
              ) : device.method === 'weekday' ? (
                <Text size="sm" className="text-muted-foreground px-2">
                  {t('money.deviceRoutine', {
                    usual: formatNumber(explain.usualKwhDay, locale, { maximumFractionDigits: 2 }),
                  })}
                </Text>
              ) : explain.factors.length > 0 ? (
                <ListGroup>
                  {explain.factors.map((factor) => (
                    <ListRow
                      key={factor.key}
                      title={t(`money.deviceFactors.${factor.key}`)}
                      value={
                        <Text
                          size="sm"
                          className={`text-right font-semibold tabular-nums ${
                            factor.kwhDay >= 0 ? 'text-warning-strong' : 'text-primary-strong'
                          }`}
                        >
                          {formatSignedCurrency(factor.amount, locale)}
                        </Text>
                      }
                    />
                  ))}
                </ListGroup>
              ) : (
                <Text size="sm" className="text-muted-foreground px-2">
                  {t('money.deviceNoFactor')}
                </Text>
              )}
            </View>
          ) : null}

          {device.advice.length > 0 ? (
            <View className="gap-2">
              <SectionLabel>{t('money.deviceAdvice')}</SectionLabel>
              <ListGroup>
                {device.advice.map((tip) => {
                  const params = Object.fromEntries(
                    Object.entries(tip.params).map(([key, value]) => [
                      key,
                      formatNumber(value, locale),
                    ]),
                  );
                  const saves = t('money.deviceSaves', {
                    money: formatCurrency(tip.savedAmount, locale, 'VND'),
                    kwh: formatNumber(tip.savedKwh, locale, { maximumFractionDigits: 1 }),
                  });
                  const subtitle = tip.avoidsTier
                    ? `${saves} · ${t('money.deviceAvoidsTier', { tier: tip.avoidsTier })}`
                    : saves;
                  return (
                    <ListRow
                      key={tip.key}
                      title={t(`money.deviceTips.${tip.key}`, { replace: params })}
                      subtitle={subtitle}
                      onPress={() => {
                        onClose();
                        router.push({
                          pathname: '/plan/new',
                          params: { add: `${device.deviceId}.${tip.key}` },
                        });
                      }}
                    />
                  );
                })}
              </ListGroup>
            </View>
          ) : null}
        </ActionsheetScrollView>
      </ActionsheetContent>
    </Actionsheet>
  );
}
