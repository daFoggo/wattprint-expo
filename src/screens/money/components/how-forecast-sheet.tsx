import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SectionLabel } from '@/components/shared/section-label';
import { InfoRow, ListGroup } from '@/components/shared/list-group';
import {
  BottomSheet,
  BottomSheetHeader,
  BottomSheetScrollBody,
} from '@/components/shared/bottom-sheet';
import { Text } from '@/components/ui/text';
import { changeSentence, forecastConfidence } from '@/features/billing/forecast';
import type { BillForecast, RunningBill } from '@/features/billing/schemas';
import { formatCurrency, formatNumber, formatSignedCurrency } from '@/lib/format';
import { useLocale } from '@/i18n/use-locale';

type HowForecastSheetProps = {
  open: boolean;
  onClose: () => void;
  bill: RunningBill;
  forecast: BillForecast;
};

export function HowForecastSheet({ open, onClose, bill, forecast }: HowForecastSheetProps) {
  const { t } = useTranslation();
  const locale = useLocale();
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
    <BottomSheet
      open={open}
      onClose={onClose}
      accessibilityLabel={t('money.howTitle')}
      contentClassName="pb-4"
    >
      <BottomSheetHeader title={t('money.howTitle')} closeLabel={t('money.close')} />
      <BottomSheetScrollBody>
        <ListGroup>
          <InfoRow
            title={t('money.how.method')}
            value={
              <Text size="sm" className="text-muted-foreground text-right">
                {t(forecast.method === 'context' ? 'money.how.context' : 'money.how.weekday')}
              </Text>
            }
          />
          <InfoRow
            title={t('money.how.certainty')}
            value={
              <Text size="sm" className="text-foreground text-right font-semibold">
                {t(`money.confidence.${confidence}`)}
              </Text>
            }
          />
          <InfoRow
            title={t('money.how.basis')}
            value={
              <Text size="sm" className="text-muted-foreground text-right">
                {dataSummary}
              </Text>
            }
          />
        </ListGroup>

        <View className="gap-2">
          <SectionLabel>{t('money.how.changeTitle')}</SectionLabel>
          {why ? (
            <ListGroup>
              {why.parts.map(([part, amount]) => (
                <InfoRow
                  key={part}
                  title={t(`money.changeParts.${part}`)}
                  value={
                    <Text
                      size="sm"
                      className={`text-right font-semibold tabular-nums ${
                        amount > 0 ? 'text-warning-strong' : 'text-primary-strong'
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
          <SectionLabel>{t('money.how.vatTitle')}</SectionLabel>
          <ListGroup>
            <InfoRow
              title={t('money.how.subtotal')}
              value={
                <Text size="sm" className="text-foreground text-right tabular-nums">
                  {formatCurrency(bill.amountBeforeVat, locale, 'VND')}
                </Text>
              }
            />
            <InfoRow
              title={vatLabel}
              value={
                <Text size="sm" className="text-foreground text-right tabular-nums">
                  {formatCurrency(bill.vatAmount, locale, 'VND')}
                </Text>
              }
            />
            <InfoRow
              title={t('money.how.total')}
              value={
                <Text size="md" className="text-foreground text-right font-semibold tabular-nums">
                  {formatCurrency(bill.amountTotal, locale, 'VND')}
                </Text>
              }
            />
            {bill.tariffDoc ? (
              <InfoRow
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
      </BottomSheetScrollBody>
    </BottomSheet>
  );
}
