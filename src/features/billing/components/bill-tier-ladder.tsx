import { useTranslation } from 'react-i18next';

import type { CurrentBill } from '@/features/billing/schemas';
import { TierLadder } from './tier-ladder';

export function BillTierLadder({ bill }: { bill: CurrentBill }) {
  const { t } = useTranslation();
  return (
    <TierLadder
      tiers={bill.tiers}
      usedKwh={bill.kwhToDate}
      forecastKwh={bill.forecastKwh}
      todayLabel={t('bill.today')}
      endLabel={t('bill.periodEnd')}
      accessibilityLabel={t('bill.ladderLabel')}
    />
  );
}
