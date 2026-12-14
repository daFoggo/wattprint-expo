import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { EyebrowCard } from '@/components/shared/eyebrow-card';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { CalendarDaysIcon } from '@/components/ui/icon';
import { Progress, ProgressFilledTrack } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import type { BillForecast, RunningBill } from '@/features/billing/schemas';
import { planProgress } from '@/features/plan/presentation';
import type { Plan } from '@/features/plan/schemas';
import { formatCurrency, formatMoneyShort, formatNumber } from '@/lib/format';
import { planTariff } from '@/lib/pricing';

/** The savings plan as a goal on Now: progress when one runs, a way to start one when none does. */
export function PlanCard({
  plan,
  bill,
  forecast,
}: {
  plan: Plan | null;
  bill?: RunningBill | null;
  forecast?: BillForecast | null;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  // Without a plan there is something to say only when the forecast gives a reason to start one.
  if (!plan) {
    if (!forecast) return null;
    return (
      <ListGroup>
        <ListRow
          icon={CalendarDaysIcon}
          title={
            forecast.next
              ? t('plan.createAvoidTier', { tier: forecast.next.tier })
              : t('plan.createSavings')
          }
          subtitle={t('now.plan.forecast', {
            money: formatMoneyShort(forecast.amount, locale),
            tier: forecast.tier,
          })}
          subtitleLines={1}
          onPress={() => router.push('/plan/new')}
        />
      </ListGroup>
    );
  }
  const progress = planProgress(plan.days, plan.actions, planTariff(bill, plan.forecastKwh));
  const kwh = (value: number) =>
    formatNumber(Math.max(0, value), locale, { maximumFractionDigits: 1 });
  return (
    <EyebrowCard eyebrow={t('now.plan.title')} href="/plan">
      <Text size="md" className="text-foreground font-semibold tabular-nums">
        {progress.savedAmount !== undefined && progress.targetAmount !== undefined
          ? t('plan.savedMoneyOf', {
              saved: formatCurrency(progress.savedAmount, locale, 'VND'),
              target: formatCurrency(progress.targetAmount, locale, 'VND'),
            })
          : t('now.plan.saved', { saved: kwh(progress.saved), target: kwh(progress.target) })}
      </Text>
      <Progress value={progress.percent} accessibilityLabel={t('plan.progress')}>
        <ProgressFilledTrack />
      </Progress>
    </EyebrowCard>
  );
}
