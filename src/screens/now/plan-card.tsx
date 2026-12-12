import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { EyebrowCard } from '@/components/eyebrow-card';
import { Button, ButtonText } from '@/components/ui/button';
import { Progress, ProgressFilledTrack } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import type { RunningBill } from '@/features/billing/schemas';
import { planProgress } from '@/features/plan/presentation';
import type { Plan } from '@/features/plan/schemas';
import { formatCurrency, formatNumber } from '@/lib/format';
import { planTariff } from '@/lib/pricing';

/** The savings plan as a goal on Now: progress when one runs, a way to start one when none does. */
export function PlanCard({ plan, bill }: { plan: Plan | null; bill?: RunningBill | null }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  if (!plan) {
    return (
      <EyebrowCard eyebrow={t('now.plan.title')}>
        <Text size="sm" className="text-muted-foreground">
          {t('now.plan.pitch')}
        </Text>
        <Button variant="secondary" onPress={() => router.push('/plan/new')}>
          <ButtonText>{t('now.plan.create')}</ButtonText>
        </Button>
      </EyebrowCard>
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
