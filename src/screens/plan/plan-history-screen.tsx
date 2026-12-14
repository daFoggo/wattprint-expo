import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { ListGroup, ListRow, RowChevron } from '@/components/shared/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { runningBillQuery } from '@/features/billing/queries';
import { outcomeOf } from '@/features/plan/math';
import { planProgress } from '@/features/plan/presentation';
import { planHistoryQuery, planKeys, planRecordQuery } from '@/features/plan/queries';
import type { PlanRecord } from '@/features/plan/schemas';
import { errorMessage } from '@/lib/errors';
import { formatCurrency, formatNumber, formatVnDayLabel } from '@/lib/format';

import { planTariff } from '@/lib/pricing';

import { PlanPage, usePlanHome } from '@/screens/plan/components/plan-page';
import {
  PlanProgress,
  PlanProgressSkeleton,
  PlanVerdict,
} from '@/screens/plan/components/plan-progress';

/** The total card, then one year of past plans. */
function HistorySkeleton() {
  return (
    <View className="gap-3">
      <Skeleton>
        <Card>
          <Bone className="h-[42px] w-32" />
          <Bone className="h-5 w-28" />
          <Bone className="h-5 w-40" />
        </Card>
      </Skeleton>
      <View className="gap-2">
        <Skeleton>
          <Bone className="h-6 w-12" />
        </Skeleton>
        <ListGroup>
          {[0, 1, 2].map((row) => (
            <View key={row} className="min-h-14 flex-row items-center gap-3 px-4 py-2">
              <Skeleton className="flex-1 flex-row items-center gap-3">
                <View className="flex-1 gap-1">
                  <Bone className="h-6 w-32" />
                  <Bone className="h-5 w-20" />
                </View>
                <View className="items-end gap-1">
                  <Bone className="h-6 w-16" />
                  <Bone className="h-6 w-20" />
                </View>
              </Skeleton>
              <RowChevron />
            </View>
          ))}
        </ListGroup>
      </View>
    </View>
  );
}

export function PlanHistory() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const { homeId, problem } = usePlanHome();
  const history = useQuery({ ...planHistoryQuery(homeId), enabled: Boolean(homeId) });
  const bill = useQuery({ ...runningBillQuery(), enabled: Boolean(history.data?.length) });
  const plans =
    history.data?.map((plan) => ({
      plan,
      result: outcomeOf({
        start_on: plan.startOn,
        end_on: plan.endOn,
        stopped_at: plan.stoppedAt,
        days: plan.days,
        sigma: plan.sigma,
      }),
    })) ?? [];
  const byYear = new Map<string, typeof plans>();
  for (const row of plans) {
    const year = row.plan.startOn.slice(0, 4);
    const group = byYear.get(year) ?? [];
    group.push(row);
    byYear.set(year, group);
  }
  const total = plans.reduce((sum, { result }) => sum + result.saved, 0);
  const currentBill = bill.data;
  const worth = currentBill?.tiers.length
    ? plans.reduce(
        (sum, { plan }) =>
          sum +
          (planProgress(plan.days, plan.actions, planTariff(currentBill, plan.forecastKwh))
            .savedAmount ?? 0),
        0,
      )
    : null;
  const number = (value: number) => formatNumber(value, locale, { maximumFractionDigits: 1 });
  return (
    <PlanPage
      title={t('plan.history')}
      tasks={homeId ? [history.refetch, ...(plans.length ? [bill.refetch] : [])] : []}
    >
      {!homeId ? (
        (problem ?? <HistorySkeleton />)
      ) : !history.data ? (
        history.isError ? (
          <ErrorState error={history.error} onRetry={() => void history.refetch()} />
        ) : history.fetchStatus === 'paused' ? (
          <OfflineState />
        ) : (
          <HistorySkeleton />
        )
      ) : !plans.length ? (
        <EmptyState title={t('plan.noHistory')} />
      ) : (
        <>
          {history.isError ? <Banner tone="error">{errorMessage(history.error, t)}</Banner> : null}
          <Card>
            <Text size="3xl" bold className="tabular-nums">
              {t('plan.kwh', { kwh: number(total) })}
            </Text>
            <Text size="sm" className="text-muted-foreground">
              {t('plan.across', { count: plans.length })}
            </Text>
            {worth !== null ? (
              <Text size="sm" className="text-muted-foreground">
                {t('plan.historyAmount', { money: formatCurrency(worth, locale, 'VND') })}
              </Text>
            ) : null}
          </Card>
          {[...byYear].map(([year, rows]) => (
            <View className="gap-2" key={year}>
              <Text bold accessibilityRole="header">
                {year}
              </Text>
              <ListGroup>
                {rows.map(({ plan, result }) => (
                  <ListRow
                    key={plan.id}
                    title={t('plan.dateSpan', {
                      from: formatVnDayLabel(plan.startOn, locale),
                      to: formatVnDayLabel(plan.endOn, locale),
                    })}
                    subtitle={[
                      result.whole
                        ? t('plan.fullCycle')
                        : t('plan.stoppedAfter', { count: result.ranDays }),
                      plan.mine ? null : t('plan.sample'),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    value={
                      <View className="items-end gap-1">
                        <Text>{t('plan.kwh', { kwh: number(result.saved) })}</Text>
                        <PlanVerdict result={result.verdict} />
                      </View>
                    }
                    onPress={() => router.push({ pathname: '/plan/[id]', params: { id: plan.id } })}
                  />
                ))}
              </ListGroup>
            </View>
          ))}
        </>
      )}
    </PlanPage>
  );
}

export function PlanDetail({ id }: { id: string }) {
  const { t } = useTranslation();
  const { homeId, problem } = usePlanHome();
  const client = useQueryClient();
  const record = useQuery({
    ...planRecordQuery(homeId, id),
    enabled: Boolean(homeId),
    placeholderData: () =>
      client.getQueryData<PlanRecord[]>(planKeys.history(homeId))?.find((plan) => plan.id === id),
  });
  const bill = useQuery({ ...runningBillQuery(), enabled: Boolean(record.data) });
  return (
    <PlanPage
      title={t('plan.result')}
      tasks={homeId ? [record.refetch, ...(record.data ? [bill.refetch] : [])] : []}
    >
      {!homeId ? (
        (problem ?? <PlanProgressSkeleton />)
      ) : record.data === undefined ? (
        record.isError ? (
          <ErrorState error={record.error} onRetry={() => void record.refetch()} />
        ) : record.fetchStatus === 'paused' ? (
          <OfflineState />
        ) : (
          <PlanProgressSkeleton />
        )
      ) : record.data ? (
        <>
          {record.isError ? <Banner tone="error">{errorMessage(record.error, t)}</Banner> : null}
          {!record.data.mine ? <Banner tone="info">{t('plan.sample')}</Banner> : null}
          <PlanProgress
            key={record.data.id}
            plan={record.data}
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
