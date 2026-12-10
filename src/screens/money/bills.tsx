import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { Banner } from '@/components/banner';
import { BarChart, type Bar } from '@/components/bar-chart';
import { DetailHeader } from '@/components/detail-header';
import { ListGroup, ListRow } from '@/components/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { CheckIcon, Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { pastBillsSummary } from '@/features/billing/forecast';
import { pastBillsQuery } from '@/features/billing/queries';
import { FULL_COVERAGE } from '@/features/billing/schemas';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { errorMessage } from '@/lib/errors';
import { formatCurrency, formatMoneyShort, formatNumber } from '@/lib/format';
import { showSnackbar } from '@/stores/snackbar-store';

import {
  formatBarMonth,
  formatCycleMonth,
  formatCycleRange,
  formatSignedPercent,
  formatVnTime,
} from './format-helpers';

export default function MoneyBills() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const past = useQuery(pastBillsQuery());
  const [selectedStart, setSelectedStart] = useState<string | null>(null);

  const { refreshing, onRefresh } = usePullRefresh(() => past.refetch(), {
    onError: () => showSnackbar(t('money.refreshFailed')),
  });

  const renderBody = () => {
    if (past.data === undefined) {
      if (past.isError) {
        return <ErrorState error={past.error} onRetry={() => void past.refetch()} />;
      }
      if (past.fetchStatus === 'paused') return <OfflineState />;
      return <LoadingState />;
    }

    if (past.data.length === 0) {
      return (
        <ScrollView
          contentContainerClassName="grow"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <EmptyState title={t('money.noPastBills')} description={t('money.noPastBillsHint')} />
        </ScrollView>
      );
    }

    const { recent, rows, averageCost } = pastBillsSummary(past.data);
    const activeKey =
      selectedStart && rows.some((row) => row.bill.periodStart === selectedStart)
        ? selectedStart
        : rows[0].bill.periodStart;
    const selectedRow = rows.find((row) => row.bill.periodStart === activeKey) ?? rows[0];

    const bars: Bar[] = recent.map((item) => ({
      key: item.periodStart,
      value: item.cost,
      label: formatBarMonth(item.periodStart, locale),
      current: item.periodStart === activeKey,
    }));

    const pausedWithCache =
      !past.isError && past.fetchStatus === 'paused' && past.dataUpdatedAt > 0;
    const selectedMissing =
      selectedRow.bill.coverage < FULL_COVERAGE
        ? t('money.missingCoverage', {
            pct: `${formatNumber(Math.round((1 - selectedRow.bill.coverage) * 100), locale)}%`,
          })
        : null;

    return (
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerClassName="gap-4 px-4 pt-2 pb-10"
      >
        {past.isError ? <Banner tone="error">{errorMessage(past.error, t)}</Banner> : null}
        {pausedWithCache ? (
          <Banner tone="info">
            {t('money.offlineCached', { time: formatVnTime(past.dataUpdatedAt, locale) })}
          </Banner>
        ) : null}

        <Card>
          <Text size="sm" className="text-muted-foreground">
            {t('money.averagePerCycle', { count: recent.length })}
          </Text>
          <Text size="3xl" bold className="text-foreground tabular-nums">
            {formatCurrency(Math.round(averageCost), locale, 'VND')}
          </Text>

          <View testID="selected-bill-callout" className="border-border gap-1 border-t pt-3">
            <View className="flex-row items-center justify-between gap-2">
              <Text size="sm" className="text-foreground font-semibold">
                {t('money.billMonth', { month: formatCycleMonth(selectedRow.bill.periodStart) })}
              </Text>
              <Text size="sm" className="text-foreground font-semibold tabular-nums">
                {formatCurrency(selectedRow.bill.cost, locale, 'VND')}
              </Text>
            </View>
            <View className="flex-row flex-wrap items-center justify-between gap-2">
              <Text size="xs" className="text-muted-foreground tabular-nums">
                {`${formatCycleRange(selectedRow.bill.periodStart, selectedRow.bill.periodEnd, locale)} · ${t(
                  'money.kwhValue',
                  { kwh: formatNumber(Math.round(selectedRow.bill.kwh), locale) },
                )}`}
              </Text>
              {selectedRow.change !== null ? (
                <Badge variant={selectedRow.change > 0 ? 'warning' : 'success'}>
                  <BadgeText>{formatSignedPercent(selectedRow.change, locale)}</BadgeText>
                </Badge>
              ) : null}
            </View>
            {selectedMissing ? (
              <Text size="xs" className="text-muted-foreground">
                {selectedMissing}
              </Text>
            ) : null}
          </View>

          <View className="relative pt-1">
            <BarChart
              bars={bars}
              accessibilityLabel={t('money.pastChartSummary', {
                count: recent.length,
                average: formatMoneyShort(averageCost, locale),
              })}
            />
            <View className="absolute inset-0 flex-row">
              {recent.map((item) => {
                const selected = item.periodStart === activeKey;
                const month = formatCycleMonth(item.periodStart);
                return (
                  <Pressable
                    key={item.periodStart}
                    testID={`select-bar-${item.periodStart}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={t('money.selectCycleLabel', {
                      month,
                      money: formatMoneyShort(item.cost, locale),
                    })}
                    onPress={() => setSelectedStart(item.periodStart)}
                    className="min-h-12 flex-1"
                  />
                );
              })}
            </View>
          </View>
        </Card>

        <ListGroup>
          {rows.map((row) => {
            const selected = row.bill.periodStart === activeKey;
            const kwhText = t('money.kwhValue', {
              kwh: formatNumber(Math.round(row.bill.kwh), locale),
            });
            const missingText =
              row.bill.coverage < FULL_COVERAGE
                ? t('money.missingCoverage', {
                    pct: `${formatNumber(Math.round((1 - row.bill.coverage) * 100), locale)}%`,
                  })
                : null;
            return (
              <ListRow
                key={row.bill.periodStart}
                testID={`bill-row-${row.bill.periodStart}`}
                title={t('money.billMonth', { month: formatCycleMonth(row.bill.periodStart) })}
                subtitle={missingText ? `${kwhText} · ${missingText}` : kwhText}
                value={
                  <View className="items-end">
                    <Text size="md" className="text-foreground font-semibold tabular-nums">
                      {formatMoneyShort(row.bill.cost, locale)}
                    </Text>
                    {row.change !== null ? (
                      <Text
                        size="xs"
                        className={`font-semibold tabular-nums ${
                          row.change > 0 ? 'text-warning' : 'text-primary-strong'
                        }`}
                      >
                        {formatSignedPercent(row.change, locale)}
                      </Text>
                    ) : null}
                  </View>
                }
                trailing={
                  selected ? (
                    <Icon as={CheckIcon} size="md" className="text-primary-strong" />
                  ) : (
                    'none'
                  )
                }
                onPress={() => setSelectedStart(row.bill.periodStart)}
              />
            );
          })}
        </ListGroup>
      </ScrollView>
    );
  };

  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader
          title={t('money.pastBillsTitle')}
          backLabel={t('money.back')}
          onBack={() => router.back()}
        />
      </View>
      {renderBody()}
    </View>
  );
}
