import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { buildOpportunities, isCycleMatched } from '@/features/plan/builder';
import { QueryState } from '@/components/states/query-state';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';
import { PreviewState } from '@/components/states/preview-state';
import { Button, ButtonText } from '@/components/ui/button';
import {
  billForecastQuery,
  deviceForecastsQuery,
  currentBillQuery,
} from '@/features/billing/queries';
import { useBillingCycleRefresh } from '@/features/billing/hooks/use-billing-day';
import { useVietnamDay } from '@/hooks/use-vietnam-day';
import { adviceLabel } from '@/features/devices/advice';
import { planBasisQuery, planQuery } from '@/features/plan/queries';
import { backgroundLoad } from '@/features/energy/days';
import { dailyStatsQuery } from '@/features/energy/queries';
import { ApiError, errorCode } from '@/lib/errors';
import { PlanPage } from '@/screens/plan/components/plan-page';
import { PlanProgress } from '@/screens/plan/components/plan-progress';
import { useLocale } from '@/i18n/use-locale';

import { usePlanHome } from './use-plan-home';
import { PlanBuilder } from './components/plan-builder';
import { NewPlanFooterSkeleton, NewPlanSkeleton } from './components/new-plan-skeleton';
import { SAMPLE_PLAN_TODAY, samplePlan } from './preview-data';
export function NewPlanScreen({ add }: { add: string[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { homeId, home, homeQueryResult } = usePlanHome();
  const enabled = Boolean(homeId);
  const current = useQuery({ ...planQuery(homeId), enabled });
  const needsPlan = enabled && current.data === null;
  const basis = useQuery({ ...planBasisQuery(homeId), enabled: needsPlan });
  const bill = useQuery({ ...currentBillQuery(), enabled: needsPlan });
  const today = useVietnamDay();
  useBillingCycleRefresh(today, bill.data?.periodEnd);
  const { refetch: refreshBasis } = basis;
  const basisEnd = basis.data?.periodEnd;
  const refreshedBasisEndRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (needsPlan && basisEnd && today > basisEnd && refreshedBasisEndRef.current !== basisEnd) {
      refreshedBasisEndRef.current = basisEnd;
      void refreshBasis();
    }
  }, [basisEnd, needsPlan, refreshBasis, today]);
  const forecast = useQuery({ ...billForecastQuery(), enabled: needsPlan });
  const devices = useQuery({ ...deviceForecastsQuery(), enabled: needsPlan });
  const baseline = useQuery({
    ...dailyStatsQuery(homeId, false),
    enabled: needsPlan && home?.detail === 'hourly',
  });
  const usesBaseline = home?.detail === 'hourly';
  const required = [current, basis, bill, forecast, devices];
  const queries = [...required, ...(usesBaseline ? [baseline] : [])];
  const tasks = (needsPlan ? queries : [current]).map((query) => () => query.refetch());
  const failure = required.find((query) => query.isError && query.data === undefined);
  const next = forecast.data?.periodEnd === basisEnd ? forecast.data?.next : null;
  const title = next ? t('plan.avoidTier', { tier: next.tier }) : t('plan.newTitle');
  const unavailable =
    basis.data !== undefined &&
    (basis.data === null || bill.data === null || forecast.data === null);
  const noTariff =
    basis.error instanceof ApiError &&
    basis.error.status === 404 &&
    errorCode(basis.error) === 'tariff_not_found';
  const pending = required.some((query) => query.data === undefined && !query.isError);
  if (
    !homeId ||
    current.data ||
    noTariff ||
    unavailable ||
    failure ||
    pending ||
    !basis.data ||
    !bill.data ||
    !forecast.data ||
    !devices.data
  ) {
    const state = !homeId ? (
      homeQueryResult.isError || homeQueryResult.fetchStatus === 'paused' ? (
        <QueryState query={homeQueryResult} skeleton={null} />
      ) : null
    ) : current.data ? (
      <EmptyState title={t('plan.running')}>
        <Button onPress={() => router.dismissTo('/plan')}>
          <ButtonText>{t('plan.title')}</ButtonText>
        </Button>
      </EmptyState>
    ) : noTariff ? (
      <EmptyState title={t('plan.refused.tariff_not_found')} />
    ) : unavailable ? (
      <PreviewState title={t('plan.noBasis')}>
        <View className="gap-3">
          <PlanProgress mode="preview" plan={samplePlan(t)} today={SAMPLE_PLAN_TODAY} />
        </View>
      </PreviewState>
    ) : failure ? (
      <ErrorState error={failure.error} onRetry={() => void failure.refetch()} />
    ) : queries.some((query) => query.fetchStatus === 'paused') ? (
      <OfflineState />
    ) : null;
    return (
      <PlanPage
        title={title}
        backIcon="close"
        tasks={homeId ? tasks : []}
        footer={state ? undefined : <NewPlanFooterSkeleton />}
      >
        {state ?? <NewPlanSkeleton />}
      </PlanPage>
    );
  }

  if (!isCycleMatched(bill.data, forecast.data, basis.data, today)) {
    return (
      <PlanPage title={title} backIcon="close" tasks={tasks}>
        <EmptyState title={t('money.forecastCycleMismatch')} />
      </PlanPage>
    );
  }
  const advice =
    devices.data.status === 'available' && devices.data.data.periodEnd === basis.data.periodEnd
      ? buildOpportunities(devices.data.data.devices, (item) => adviceLabel(item, locale, t))
      : [];
  const currentBaseline = usesBaseline ? baseline.data : undefined;
  return (
    <PlanBuilder
      key={homeId}
      homeId={homeId}
      title={title}
      add={add}
      advice={advice}
      basis={basis.data}
      today={today}
      forecast={forecast.data.kwh}
      tiers={bill.data.tiers}
      vat={bill.data.vatRate}
      load={currentBaseline ? backgroundLoad(currentBaseline.baseline, currentBaseline.now) : null}
      tasks={tasks}
      refreshError={queries.find((query) => query.isError)?.error}
    />
  );
}
