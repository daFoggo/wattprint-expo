import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/components/states/empty-state';
import { Button, ButtonText } from '@/components/ui/button';
import { planQuery } from '@/features/plan/queries';

import { PlanBuilder } from './plan-builder';
import { PlanProgress } from './plan-progress';
import { PlanQueryContent, PlanScreen } from './plan-screen';

export function Plan({ pick }: { pick?: string }) {
  const { t } = useTranslation();
  return (
    <PlanScreen title={t('plan.title')}>
      <PlanContent pick={pick} />
    </PlanScreen>
  );
}

function PlanContent({ pick }: { pick?: string }) {
  const { t } = useTranslation();
  const query = useQuery(planQuery());
  return (
    <PlanQueryContent query={query}>
      {({ status, running, suggestions }) => (
        <>
          {status === 'running' && running ? (
            <PlanProgress key={running.id} plan={running} />
          ) : suggestions.length ? (
            <PlanBuilder key={pick} suggestions={suggestions} pick={pick} />
          ) : (
            <EmptyState title={t('plan.empty')} />
          )}
          <Button variant="ghost" onPress={() => router.push('/plan/history')}>
            <ButtonText>{t('plan.history')}</ButtonText>
          </Button>
        </>
      )}
    </PlanQueryContent>
  );
}
