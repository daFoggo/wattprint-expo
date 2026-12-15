import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ActionRow, InfoRow, ListGroup } from '@/components/shared/list-group';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Card } from '@/components/ui/card';
import { CalendarDaysIcon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { percentChange } from '@/features/billing/forecast';
import { pastBillsQuery } from '@/features/billing/queries';
import { formatMoneyShort, formatNumber, formatSignedPercent } from '@/lib/format';
import { formatCycleMonth } from '@/features/billing/format';
import { useLocale } from '@/i18n/use-locale';

export function PastBillsRow({ hasHome }: { hasHome: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  // The screen's observer fetches; a row that mounts later must not ask again.
  const past = useQuery({
    ...pastBillsQuery(),
    enabled: hasHome,
    refetchOnMount: false,
    retryOnMount: false,
  });
  const pastList = past.data ?? [];
  const latestPast = pastList[pastList.length - 1];
  const previousPast = pastList[pastList.length - 2];
  const latestPastChange =
    latestPast && previousPast ? percentChange(latestPast.cost, previousPast.cost) : null;
  // The past bills wait only for their own query.
  return past.data === undefined && past.isError ? (
    <Card>
      <ErrorState
        className="flex-none p-2"
        title={t('money.pastBillsTitle')}
        error={past.error}
        onRetry={() => void past.refetch()}
      />
    </Card>
  ) : past.data !== undefined ? (
    <ListGroup>
      {latestPast ? (
        <ActionRow
          testID="money-past-bills-row"
          icon={CalendarDaysIcon}
          title={t('money.billMonth', { month: formatCycleMonth(latestPast.periodStart) })}
          subtitle={t('money.kwhValue', {
            kwh: formatNumber(Math.round(latestPast.kwh), locale),
          })}
          value={
            <View className="items-end">
              <Text size="md" className="text-foreground font-semibold tabular-nums">
                {formatMoneyShort(latestPast.cost, locale)}
              </Text>
              {latestPastChange !== null ? (
                <Text
                  size="xs"
                  className={`font-semibold tabular-nums ${
                    latestPastChange > 0 ? 'text-warning-strong' : 'text-primary-strong'
                  }`}
                >
                  {formatSignedPercent(latestPastChange, locale)}
                </Text>
              ) : null}
            </View>
          }
          onPress={() => router.push('/money/bills')}
        />
      ) : (
        <ActionRow
          testID="money-past-bills-row"
          icon={CalendarDaysIcon}
          title={t('money.pastBillsTitle')}
          subtitle={t('money.noPastBills')}
          onPress={() => router.push('/money/bills')}
        />
      )}
    </ListGroup>
  ) : past.fetchStatus !== 'paused' ? (
    <PastRowSkeleton />
  ) : null;
}

/** The past-bills row on its way. */
function PastRowSkeleton() {
  const { t } = useTranslation();
  return (
    <ListGroup>
      <InfoRow
        icon={CalendarDaysIcon}
        title={t('money.pastBillsTitle')}
        trailing="chevron"
        value={
          <Skeleton>
            <Bone className="h-6 w-16" />
          </Skeleton>
        }
      />
    </ListGroup>
  );
}
