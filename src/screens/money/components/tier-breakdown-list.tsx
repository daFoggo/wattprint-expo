import { memo } from 'react';
import type { RunningBill } from '@/features/billing/schemas';
import { SectionLabel } from '@/components/shared/section-label';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListGroup, ListRow } from '@/components/shared/list-group';
import { Text } from '@/components/ui/text';
import { TIER_BG_CLASSES } from '@/features/billing/tier-colors';
import { formatCurrency, formatNumber } from '@/lib/format';

export const TierBreakdownList = memo(function TierBreakdownList({
  running,
}: {
  running: RunningBill;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const vnd = (amount: number) => formatCurrency(amount, locale, 'VND');
  const kwh = (value: number) => formatNumber(value, locale, { maximumFractionDigits: 1 });
  return (
    <View className="gap-2">
      <SectionLabel>{t('money.how.vatTitle')}</SectionLabel>
      {running.tariffStraddle ? (
        <Text size="sm" className="text-muted-foreground">
          {t('money.currentTariffTiers')}
        </Text>
      ) : null}
      <ListGroup>
        {running.tiers
          .filter((tier) => tier.kwh > 0)
          .map((tier) => (
            <ListRow
              key={tier.index}
              testID={`tier-row-${tier.index}`}
              leading={
                <View
                  className={`size-3 shrink-0 rounded-full ${TIER_BG_CLASSES[(tier.index - 1) % TIER_BG_CLASSES.length]}`}
                />
              }
              title={t('money.tierDetail', {
                tier: tier.index,
                range:
                  tier.toKwh === null
                    ? t('money.tierAbove', { from: kwh(tier.fromKwh) })
                    : t('money.tierBetween', { from: kwh(tier.fromKwh), to: kwh(tier.toKwh) }),
              })}
              subtitle={t('money.tierUse', { kwh: kwh(tier.kwh), rate: vnd(tier.price) })}
              value={vnd(tier.amount)}
            />
          ))}
        <ListRow title={t('money.how.subtotal')} value={vnd(running.amountBeforeVat)} />
        <ListRow
          title={
            running.tariffStraddle
              ? t('money.how.vatMixed')
              : t('money.how.vat', {
                  pct: formatNumber(Math.round(running.vatRate * 100), locale),
                })
          }
          value={vnd(running.vatAmount)}
        />
        <ListRow title={t('money.how.total')} value={vnd(running.amountTotal)} />
      </ListGroup>
    </View>
  );
});
