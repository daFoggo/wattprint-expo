import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ActionRow, ListGroup } from '@/components/shared/list-group';
import { ErrorState } from '@/components/states/error-state';
import { Button, ButtonText } from '@/components/ui/button';
import { Progress, ProgressFilledTrack } from '@/components/ui/progress';
import type { BillForecast, RunningBill } from '@/features/billing/schemas';
import { progressForPlan } from '@/features/plan/presentation';
import { planQuery } from '@/features/plan/queries';

type Props = { homeId: string } & (
  | { mode: 'no-tariff' }
  | {
      mode: 'cycle';
      running: RunningBill;
      forecastData: BillForecast | null | undefined;
      forecastFailed: boolean;
    }
);

export function MoneyPlanRow(props: Props) {
  const { homeId } = props;
  const { t } = useTranslation();
  // The screen's observer fetches; a row that mounts later must not ask again.
  const plan = useQuery({
    ...planQuery(homeId),
    enabled: Boolean(homeId),
    refetchOnMount: false,
    retryOnMount: false,
  });
  const progress = plan.data
    ? progressForPlan(plan.data, props.mode === 'cycle' ? props.running : null)
    : null;
  const activePlan = progress ? (
    <ActionRow
      title={t('plan.running')}
      onPress={() => router.push('/plan')}
      value={
        <Progress className="w-20" value={progress.percent} accessibilityLabel={t('plan.progress')}>
          <ProgressFilledTrack />
        </Progress>
      }
    />
  ) : null;

  if (props.mode === 'no-tariff') {
    return activePlan ? <ListGroup className="mx-4">{activePlan}</ListGroup> : null;
  }
  const { forecastData, forecastFailed } = props;
  return (
    activePlan ??
    (forecastData && plan.data === null ? (
      <Button onPress={() => router.push('/plan/new')}>
        <ButtonText>
          {forecastData.next
            ? t('plan.createAvoidTier', { tier: forecastData.next.tier })
            : t('plan.createSavings')}
        </ButtonText>
      </Button>
    ) : plan.isError && !forecastFailed ? (
      <ErrorState
        className="flex-none p-2"
        error={plan.error}
        onRetry={() => void plan.refetch()}
      />
    ) : null)
  );
}
