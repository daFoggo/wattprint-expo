import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BarChart, type Bar } from '@/components/charts/bar-chart';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { CheckIcon, Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { pastBillsSummary } from '@/features/billing/forecast';
import { FULL_COVERAGE, type PastBill } from '@/features/billing/schemas';
import { formatCurrency, formatMoneyShort, formatNumber } from '@/lib/format';

import {
  formatBarMonth,
  formatCycleMonth,
  formatCycleRange,
  formatSignedPercent,
} from '@/screens/money/format-helpers';

/** The history on its way: average card with the selected bill and chart, then one row per cycle. */
export function PastBillsSkeleton() {
  return (
    <Skeleton className="gap-4">
      <Card>
        <Bone className="h-5 w-40" />
        <Bone className="h-[42px] w-40" />
        <View className="border-border gap-1 border-t pt-3">
          <View className="flex-row justify-between gap-2">
            <Bone className="h-5 w-28" />
            <Bone className="h-5 w-20" />
          </View>
          <View className="flex-row justify-between gap-2">
            <Bone className="h-4 w-40" />
            <Bone className="h-6 w-14" />
          </View>
        </View>
        <View className="gap-2 pt-1">
          <Bone className="h-32 rounded-2xl" />
          <Bone className="h-4" />
        </View>
      </Card>
      <ListGroup>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} className="min-h-14 flex-row items-center gap-3 px-4 py-2">
            <View className="flex-1 gap-1">
              <Bone className="h-6 w-28" />
              <Bone className="h-5 w-20" />
            </View>
            <View className="items-end">
              <Bone className="h-6 w-16" />
              <Bone className="h-4 w-10" />
            </View>
          </View>
        ))}
      </ListGroup>
    </Skeleton>
  );
}

export function PastBillsView({
  bills,
  selectedStart = null,
  onSelect,
}: {
  bills: readonly PastBill[];
  selectedStart?: string | null;
  onSelect?: (periodStart: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;

  const { recent, rows, averageCost } = pastBillsSummary(bills);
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

  const selectedMissing =
    selectedRow.bill.coverage < FULL_COVERAGE
      ? t('money.missingCoverage', {
          pct: `${formatNumber(Math.round((1 - selectedRow.bill.coverage) * 100), locale)}%`,
        })
      : null;

  return (
    <View className="gap-4">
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
          {onSelect ? (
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
                    onPress={() => onSelect(item.periodStart)}
                    className="min-h-12 flex-1"
                  />
                );
              })}
            </View>
          ) : null}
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
                        row.change > 0 ? 'text-warning-strong' : 'text-primary-strong'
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
              onPress={onSelect ? () => onSelect(row.bill.periodStart) : undefined}
            />
          );
        })}
      </ListGroup>
    </View>
  );
}
