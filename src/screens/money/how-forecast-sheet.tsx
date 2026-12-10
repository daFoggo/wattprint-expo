import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListGroup, ListRow } from '@/components/list-group';
import { SheetHeader } from '@/components/sheet-header';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
  ActionsheetScrollView,
} from '@/components/ui/actionsheet';
import { Text } from '@/components/ui/text';
import { changeSentence, forecastConfidence } from '@/features/billing/forecast';
import type { BillForecast, RunningBill } from '@/features/billing/schemas';
import { formatCurrency, formatNumber } from '@/lib/format';

import { formatSignedCurrency } from './format-helpers';

type HowForecastSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  bill: RunningBill;
  forecast: BillForecast;
};

export function HowForecastSheet({ isOpen, onClose, bill, forecast }: HowForecastSheetProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const confidence = forecastConfidence(forecast);
  const why = changeSentence(forecast);

  const errorPctLabel = forecast.accuracy
    ? formatNumber(forecast.accuracy.errorPct, locale, { maximumFractionDigits: 1 })
    : null;
  const dataSummary = forecast.accuracy
    ? forecast.accuracy.source === 'cycle'
      ? t('money.how.checkedCycle', { pct: errorPctLabel })
      : t('money.how.checkedBacktest', { cycles: forecast.accuracy.cycles, pct: errorPctLabel })
    : t('money.how.basisDays', { days: forecast.basisDays });

  const vatLabel = bill.tariffStraddle
    ? t('money.how.vatMixed')
    : t('money.how.vat', {
        pct: formatNumber(Math.round(bill.vatRate * 100), locale),
      });

  return (
    <Actionsheet isOpen={isOpen} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent accessibilityLabel={t('money.howTitle')} className="pb-4">
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <View className="w-full">
          <SheetHeader
            title={t('money.howTitle')}
            closeLabel={t('money.close')}
            onClose={onClose}
          />
        </View>
        <ActionsheetScrollView className="w-full" contentContainerClassName="gap-4 px-4 pb-6">
          <ListGroup>
            <ListRow
              title={t('money.how.method')}
              value={
                <Text size="sm" className="text-muted-foreground text-right">
                  {t(forecast.method === 'context' ? 'money.how.context' : 'money.how.weekday')}
                </Text>
              }
            />
            <ListRow
              title={t('money.how.certainty')}
              value={
                <Text size="sm" className="text-foreground text-right font-semibold">
                  {t(`money.confidence.${confidence}`)}
                </Text>
              }
            />
            <ListRow
              title={t('money.how.basis')}
              value={
                <Text size="sm" className="text-muted-foreground text-right">
                  {dataSummary}
                </Text>
              }
            />
          </ListGroup>

          <View className="gap-2">
            <Text size="xs" className="text-muted-foreground px-2 font-bold uppercase">
              {t('money.how.changeTitle')}
            </Text>
            {why ? (
              <ListGroup>
                {why.parts.map(([part, amount]) => (
                  <ListRow
                    key={part}
                    title={t(`money.changeParts.${part}`)}
                    value={
                      <Text
                        size="sm"
                        className={`text-right font-semibold tabular-nums ${
                          amount > 0 ? 'text-warning' : 'text-primary-strong'
                        }`}
                      >
                        {formatSignedCurrency(amount, locale)}
                      </Text>
                    }
                  />
                ))}
              </ListGroup>
            ) : (
              <Text size="sm" className="text-muted-foreground px-2">
                {t('money.how.changeNone')}
              </Text>
            )}
          </View>

          <View className="gap-2">
            <Text size="xs" className="text-muted-foreground px-2 font-bold uppercase">
              {t('money.how.vatTitle')}
            </Text>
            <ListGroup>
              <ListRow
                title={t('money.how.subtotal')}
                value={
                  <Text size="sm" className="text-foreground text-right tabular-nums">
                    {formatCurrency(bill.amountBeforeVat, locale, 'VND')}
                  </Text>
                }
              />
              <ListRow
                title={vatLabel}
                value={
                  <Text size="sm" className="text-foreground text-right tabular-nums">
                    {formatCurrency(bill.vatAmount, locale, 'VND')}
                  </Text>
                }
              />
              <ListRow
                title={t('money.how.total')}
                value={
                  <Text size="md" className="text-foreground text-right font-semibold tabular-nums">
                    {formatCurrency(bill.amountTotal, locale, 'VND')}
                  </Text>
                }
              />
              {bill.tariffDoc ? (
                <ListRow
                  title={t('money.how.tariffDoc')}
                  value={
                    <Text size="sm" className="text-muted-foreground text-right">
                      {bill.tariffDoc}
                    </Text>
                  }
                />
              ) : null}
            </ListGroup>
          </View>
        </ActionsheetScrollView>
      </ActionsheetContent>
    </Actionsheet>
  );
}
