import { QueryState } from '@/components/states/query-state';

import { LivePlanProgress } from './components/live-plan-progress';
import { PlanProgressSkeleton } from './components/plan-progress-skeleton';
import { usePlanHome } from './use-plan-home';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { RoundIconButton } from '@/components/shared/round-icon-button';
import { SheetHeader } from '@/components/shared/sheet-header';
import { PreviewState } from '@/components/states/preview-state';
import { BottomSheet } from '@/components/shared/bottom-sheet';
import { Button, ButtonText } from '@/components/ui/button';
import { ClockIcon, Icon, ThreeDotsIcon } from '@/components/ui/icon';
import { deviceForecastsQuery, currentBillQuery } from '@/features/billing/queries';
import { adviceLabel } from '@/features/devices/advice';
import { useStopPlan } from '@/features/plan/hooks/use-plan-mutations';
import { planQuery } from '@/features/plan/queries';
import { backgroundLoad } from '@/features/energy/days';
import { dailyStatsQuery } from '@/features/energy/queries';
import { errorMessage } from '@/lib/errors';

import { PlanPage } from '@/screens/plan/components/plan-page';
import { PlanProgress } from '@/screens/plan/components/plan-progress';
import { SAMPLE_PLAN_TODAY, samplePlan } from './preview-data';

export function CurrentPlanScreen() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const { homeId, home, homeQueryResult } = usePlanHome();
  const current = useQuery({ ...planQuery(homeId), enabled: Boolean(homeId) });
  const bill = useQuery({ ...currentBillQuery(), enabled: Boolean(current.data) });
  const forecasts = useQuery({ ...deviceForecastsQuery(), enabled: Boolean(current.data) });
  const labels = new Map(
    forecasts.data?.status === 'available'
      ? forecasts.data.data.devices.flatMap((device) =>
          device.advice.map(
            (item) => [`${device.deviceId}.${item.key}`, adviceLabel(item, locale, t)] as const,
          ),
        )
      : [],
  );
  const measuresStandby =
    home?.detail === 'hourly' && current.data?.actions.some((action) => action.key === 'always_on');
  const baseline = useQuery({
    ...dailyStatsQuery(homeId, false),
    enabled: Boolean(measuresStandby),
  });
  const standbyW =
    measuresStandby && baseline.data
      ? backgroundLoad(baseline.data.baseline, baseline.data.now)
      : null;
  const stop = useStopPlan(homeId);
  const [menu, setMenu] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const onHistory = () => router.push('/plan/history');
  return (
    <PlanPage
      title={t('plan.title')}
      tasks={
        homeId
          ? [
              current.refetch,
              ...(current.data ? [bill.refetch, forecasts.refetch] : []),
              ...(measuresStandby ? [baseline.refetch] : []),
            ]
          : []
      }
      trailing={
        current.data ? (
          <RoundIconButton accessibilityLabel={t('plan.options')} onPress={() => setMenu(true)}>
            <Icon as={ThreeDotsIcon} size="xl" />
          </RoundIconButton>
        ) : (
          <RoundIconButton accessibilityLabel={t('plan.history')} onPress={onHistory}>
            <Icon as={ClockIcon} size="xl" />
          </RoundIconButton>
        )
      }
      footer={
        homeId && current.data === null ? (
          <View className="pt-2 pb-4">
            <Button onPress={() => router.push('/plan/new')}>
              <ButtonText>{t('plan.create')}</ButtonText>
            </Button>
          </View>
        ) : undefined
      }
    >
      {!homeId ? (
        <QueryState query={homeQueryResult} skeleton={<PlanProgressSkeleton />} />
      ) : current.data === undefined ? (
        <QueryState query={current} skeleton={<PlanProgressSkeleton />} />
      ) : current.data ? (
        <>
          {current.isError ? <Banner tone="error">{errorMessage(current.error, t)}</Banner> : null}
          {bill.data === null ? <Banner tone="info">{t('plan.noTariff')}</Banner> : null}
          {stop.isError ? <Banner tone="error">{errorMessage(stop.error, t)}</Banner> : null}
          <LivePlanProgress
            mode="active"
            key={current.data.id}
            plan={current.data}
            bill={bill.data}
            labels={labels}
            standbyW={standbyW}
          />
          <BottomSheet open={menu} onClose={() => setMenu(false)} handle="hidden">
            <SheetHeader
              title={t('plan.options')}
              closeLabel={t('plan.close')}
              onClose={() => setMenu(false)}
            />
            <ListGroup className="w-full">
              <ListRow
                title={t('plan.history')}
                onPress={() => {
                  setMenu(false);
                  onHistory();
                }}
              />
              <ListRow
                title={t('plan.stop')}
                tone="danger"
                onPress={() => {
                  setMenu(false);
                  setConfirm(true);
                }}
              />
            </ListGroup>
          </BottomSheet>
          <ConfirmDialog
            open={confirm}
            title={t('plan.stop')}
            body={t('plan.stopBody')}
            tone="danger"
            confirmLabel={t('plan.stop')}
            cancelLabel={t('plan.cancel')}
            busy={stop.isPending}
            onCancel={() => setConfirm(false)}
            onConfirm={() => stop.mutate(undefined, { onSettled: () => setConfirm(false) })}
          />
        </>
      ) : (
        <PreviewState title={t('plan.empty')} hint={t('plan.previewHint')}>
          <View className="gap-3">
            <PlanProgress mode="preview" plan={samplePlan(t)} today={SAMPLE_PLAN_TODAY} />
          </View>
        </PreviewState>
      )}
    </PlanPage>
  );
}
