import { QueryState } from '@/components/states/query-state';

import { LivePlanProgress } from './components/live-plan-progress';
import { PlanProgressSkeleton } from './components/plan-progress-skeleton';
import { usePlanHome } from './use-plan-home';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Banner } from '@/components/shared/banner';
import { EmptyState } from '@/components/states/empty-state';
import { currentBillQuery } from '@/features/billing/queries';
import { planKeys, planRecordQuery } from '@/features/plan/queries';
import type { PlanRecord } from '@/features/plan/schemas';
import { errorMessage } from '@/lib/errors';

import { PlanPage } from '@/screens/plan/components/plan-page';

export function PlanDetailScreen({ id }: { id: string }) {
  const { t } = useTranslation();
  const { homeId, homeQueryResult } = usePlanHome();
  const client = useQueryClient();
  const record = useQuery({
    ...planRecordQuery(homeId, id),
    enabled: Boolean(homeId),
    placeholderData: () =>
      client.getQueryData<PlanRecord[]>(planKeys.history(homeId))?.find((plan) => plan.id === id),
  });
  const bill = useQuery({ ...currentBillQuery(), enabled: Boolean(record.data) });
  return (
    <PlanPage
      title={t('plan.result')}
      tasks={homeId ? [record.refetch, ...(record.data ? [bill.refetch] : [])] : []}
    >
      {!homeId ? (
        <QueryState query={homeQueryResult} skeleton={<PlanProgressSkeleton />} />
      ) : record.data === undefined ? (
        <QueryState query={record} skeleton={<PlanProgressSkeleton />} />
      ) : record.data ? (
        <>
          {record.isError ? <Banner tone="error">{errorMessage(record.error, t)}</Banner> : null}
          {!record.data.mine ? <Banner tone="info">{t('plan.sample')}</Banner> : null}
          <LivePlanProgress
            mode="completed"
            key={record.data.id}
            record={record.data}
            bill={bill.data}
          />
        </>
      ) : (
        <EmptyState title={t('plan.notFound')} />
      )}
    </PlanPage>
  );
}
