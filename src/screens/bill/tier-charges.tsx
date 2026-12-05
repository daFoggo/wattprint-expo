import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Divider } from '@/components/ui/divider';
import { ChevronDownIcon, ChevronUpIcon, Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { costOf } from '@/features/billing/bill-selectors';
import type { CurrentBill } from '@/features/billing/schemas';
import { formatCurrency, formatMoneyShort, formatNumber } from '@/lib/format';

export function TierCharges({ bill }: { bill: CurrentBill }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <Card className="gap-3">
      <Pressable
        className="min-h-12 flex-row items-center justify-between gap-3"
        accessibilityRole="button"
        aria-expanded={open}
        onPress={() => setOpen(!open)}
      >
        <Text size="lg" bold className="flex-1">
          {t('bill.tierCharges')}
        </Text>
        <Icon as={open ? ChevronUpIcon : ChevronDownIcon} />
      </Pressable>
      {open ? <TierRows bill={bill} /> : null}
    </Card>
  );
}

function TierRows({ bill }: { bill: CurrentBill }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const vat = bill.costToDate - costOf(bill.kwhToDate, bill.tiers, 0);
  return (
    <>
      {bill.tiers.map((tier) => {
        const kwh = Math.max(
          0,
          Math.min(bill.kwhToDate, tier.toKwh ?? bill.kwhToDate) - tier.fromKwh,
        );
        return (
          <View key={tier.index} className="flex-row flex-wrap items-center justify-between gap-2">
            <View className="min-w-24 flex-1">
              <Text size="sm" bold={tier.index === bill.tier}>
                {t('bill.tier', { tier: tier.index })}
              </Text>
              <Text size="xs" className="text-muted-foreground">
                {t('bill.unitPrice', { price: formatCurrency(tier.price, locale, 'VND') })}
              </Text>
            </View>
            <Text size="sm" className="tabular-nums">
              {t('bill.kwh', { value: formatNumber(kwh, locale, { maximumFractionDigits: 1 }) })}
            </Text>
            <Text size="sm" bold className="min-w-16 text-right tabular-nums">
              {formatMoneyShort(costOf(bill.kwhToDate, [tier], 0), locale)}
            </Text>
          </View>
        );
      })}
      <Divider />
      <View className="flex-row flex-wrap justify-between gap-2">
        <Text size="sm">
          {t('bill.vat', {
            rate: formatNumber(bill.vatRate, locale, {
              style: 'percent',
              maximumFractionDigits: 2,
            }),
          })}
        </Text>
        <Text size="sm" bold>
          {formatCurrency(vat, locale, 'VND')}
        </Text>
      </View>
      <View className="flex-row flex-wrap justify-between gap-2">
        <Text bold>{t('bill.totalToDate')}</Text>
        <Text bold>{formatCurrency(bill.costToDate, locale, 'VND')}</Text>
      </View>
    </>
  );
}
