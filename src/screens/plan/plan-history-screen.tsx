import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { summarizePlanHistory } from '@/features/plan/presentation';
import { PlanVerdict } from '@/features/plan/components/plan-verdict';
import { QueryState } from '@/components/states/query-state';
import { Banner } from '@/components/shared/banner';
import { ActionRow, ListGroup, RowChevron } from '@/components/shared/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { currentBillQuery } from '@/features/billing/queries';
import { planHistoryQuery } from '@/features/plan/queries';
import { errorMessage } from '@/lib/errors';
import { formatCurrency, formatNumber, formatVnDayLabel } from '@/lib/format';
import { PlanPage } from '@/screens/plan/components/plan-page';
import { useLocale } from '@/i18n/use-locale';

import { usePlanHome } from './use-plan-home';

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

export function PlanHistoryScreen() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { homeId, homeQueryResult } = usePlanHome();
  const history = useQuery({ ...planHistoryQuery(homeId), enabled: Boolean(homeId) });
  const bill = useQuery({ ...currentBillQuery(), enabled: Boolean(history.data?.length) });
  const { plans, byYear, total, worth } = summarizePlanHistory(history.data ?? [], bill.data);
  const number = (value: number) => formatNumber(value, locale, { maximumFractionDigits: 1 });
  return (
    <PlanPage
      title={t('plan.history')}
      tasks={homeId ? [history.refetch, ...(plans.length ? [bill.refetch] : [])] : []}
    >
      {!homeId ? (
        <QueryState query={homeQueryResult} skeleton={<HistorySkeleton />} />
      ) : !history.data ? (
        <QueryState query={history} skeleton={<HistorySkeleton />} />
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
                  <ActionRow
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
