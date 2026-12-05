import { Trans, useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EyebrowCard } from '@/components/eyebrow-card';
import { HeadlineEm } from '@/components/headline';
import { Progress, ProgressFilledTrack } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import type { CurrentBill } from '@/features/billing/schemas';
import type { Plan } from '@/features/plan/schemas';
import { formatMoneyShort } from '@/lib/format';

import { formatAmount } from './format-amount';

const DAY_MS = 86_400_000;

export function PlanCard({ bill, plan }: { bill: CurrentBill; plan: Plan }) {
  const { t, i18n } = useTranslation();
  const running = plan.status === 'running' ? plan.running : null;
  if (!running) {
    return (
      <EyebrowCard eyebrow={t('money.plan')} href="/plan">
        <Text size="lg" bold>
          {t(plan.status === 'ended' ? 'money.planEnded' : 'money.noPlan')}
        </Text>
      </EyebrowCard>
    );
  }

  const { saved, target, startDate, endDate } = running;
  const locale = i18n.language;
  const start = Date.parse(startDate);
  const end = Date.parse(endDate);
  const today = Date.parse(bill.periodStart) + (bill.day - 1) * DAY_MS;
  const elapsed = Math.min(1, Math.max(0, (today - start) / Math.max(DAY_MS, end - start)));
  const date = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'numeric',
    timeZone: 'UTC',
  }).format(end);
  const progress = target > 0 ? Math.min(100, (saved / target) * 100) : 100;
  const totals = {
    saved: formatAmount(saved, locale),
    target: formatMoneyShort(target, locale),
  };

  return (
    <EyebrowCard eyebrow={t('money.plan')} href="/plan">
      <View className="gap-2">
        <Text size="lg" bold>
          <Trans i18nKey="money.saved" values={totals} components={{ em: <HeadlineEm /> }} />
        </Text>
        <Progress value={progress} accessibilityLabel={t('money.plan')}>
          <ProgressFilledTrack />
        </Progress>
        <Text size="sm" className="text-muted-foreground">
          {t(
            progress === 100
              ? 'money.targetMet'
              : saved >= target * elapsed
                ? 'money.onTrack'
                : 'money.behind',
            {
              date,
            },
          )}
        </Text>
      </View>
    </EyebrowCard>
  );
}
