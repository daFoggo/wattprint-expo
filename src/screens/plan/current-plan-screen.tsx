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
import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';
import { PreviewState } from '@/components/states/preview-state';
import { Actionsheet, ActionsheetBackdrop, ActionsheetContent } from '@/components/ui/actionsheet';
import { Button, ButtonText } from '@/components/ui/button';
import { ClockIcon, Icon, ThreeDotsIcon } from '@/components/ui/icon';
import { deviceForecastsQuery, runningBillQuery } from '@/features/billing/queries';
import { adviceLabel } from '@/features/devices/components/device-tip-card';
import { useStopPlan } from '@/features/plan/hooks/use-plan-mutations';
import { planQuery } from '@/features/plan/queries';
import { backgroundLoad } from '@/features/stats/days';
import { dailyStatsQuery } from '@/features/stats/queries';
import { errorMessage } from '@/lib/errors';

import { PlanPage, usePlanHome } from '@/screens/plan/components/plan-page';
import { PlanProgress, PlanProgressSkeleton } from '@/screens/plan/components/plan-progress';
import { SAMPLE_PLAN_AS_OF, samplePlan } from './sample';

export function CurrentPlan() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const { homeId, home, problem } = usePlanHome();
  const current = useQuery({ ...planQuery(homeId), enabled: Boolean(homeId) });
  const bill = useQuery({ ...runningBillQuery(), enabled: Boolean(current.data) });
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
  const baseline = useQuery({ ...dailyStatsQuery(false), enabled: Boolean(measuresStandby) });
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
        (problem ?? <PlanProgressSkeleton />)
      ) : current.data === undefined ? (
        current.isError ? (
          <ErrorState error={current.error} onRetry={() => void current.refetch()} />
        ) : current.fetchStatus === 'paused' ? (
          <OfflineState />
        ) : (
          <PlanProgressSkeleton />
        )
      ) : current.data ? (
        <>
          {current.isError ? <Banner tone="error">{errorMessage(current.error, t)}</Banner> : null}
          {bill.data === null ? <Banner tone="info">{t('plan.noTariff')}</Banner> : null}
          {stop.isError ? <Banner tone="error">{errorMessage(stop.error, t)}</Banner> : null}
          <PlanProgress
            key={current.data.id}
            plan={current.data}
            bill={bill.data}
            labels={labels}
            standbyW={standbyW}
          />
          <Actionsheet isOpen={menu} onClose={() => setMenu(false)}>
            <ActionsheetBackdrop />
            <ActionsheetContent>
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
            </ActionsheetContent>
          </Actionsheet>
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
            <PlanProgress plan={samplePlan(t)} asOf={SAMPLE_PLAN_AS_OF} />
          </View>
        </PreviewState>
      )}
    </PlanPage>
  );
}
