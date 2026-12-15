import { memo } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import type { BillForecast, RunningBill } from '@/features/billing/schemas';
import { EyebrowCard } from '@/components/shared/eyebrow-card';
import { Headline, HeadlineEm } from '@/components/shared/headline';
import { Text } from '@/components/ui/text';
import { TierLadder } from '@/screens/money/components/tier-ladder';
import { remainingToNextTier } from '@/features/billing/forecast';
import { formatCurrency, formatNumber } from '@/lib/format';
import { useLocale } from '@/i18n/use-locale';

export const BillTierCard = memo(function BillTierCard({
  running,
  forecastData,
}: {
  running: RunningBill;
  forecastData: BillForecast | null | undefined;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const usedLabel = formatNumber(running.kwh, locale, { maximumFractionDigits: 1 });
  const remaining = remainingToNextTier(running);
  const topTier = running.tiers[running.tiers.length - 1];
  return (
    <EyebrowCard eyebrow={t('money.tiersEyebrow')}>
      <Headline>
        <Trans
          t={t}
          i18nKey="money.currentTier"
          values={{ tier: running.tier }}
          components={{ em: <HeadlineEm /> }}
        />
      </Headline>
      <TierLadder
        tiers={running.tiers}
        usedKwh={running.kwh}
        usedTier={running.tier}
        forecastTier={forecastData?.tier}
        forecastKwh={forecastData ? forecastData.kwh : running.kwh}
        todayLabel={t('money.today')}
        endLabel={t('money.periodEnd')}
        accessibilityLabel={
          forecastData
            ? t('money.tierChart', {
                tier: running.tier,
                used: usedLabel,
                forecast: formatNumber(forecastData.kwh, locale, { maximumFractionDigits: 1 }),
              })
            : t('money.tierChartNoForecast', { tier: running.tier, used: usedLabel })
        }
      />
      <Text size="sm" className="text-muted-foreground tabular-nums">
        {remaining
          ? t('money.remainingToTier', {
              kwh: formatNumber(Math.round(remaining.kwhLeft), locale),
              tier: remaining.nextTier,
              price: formatCurrency(remaining.nextPrice, locale, 'VND'),
            })
          : t('money.topTierSummary', {
              price: formatCurrency(topTier.price, locale, 'VND'),
            })}
      </Text>
    </EyebrowCard>
  );
});
