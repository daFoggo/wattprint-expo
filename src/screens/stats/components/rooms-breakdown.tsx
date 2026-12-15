import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { buildBarBreakdown } from '@/features/energy/rooms';
import { DeviceIcon } from '@/components/shared/device-icon';
import { ActionRow, ListGroup } from '@/components/shared/list-group';
import { Legend, StackBar } from '@/components/charts/stack-bar';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { type RoomCategory } from '@/features/energy/rooms';
import { formatMoneyShort, formatNumber } from '@/lib/format';

import { ForecastPending } from './rooms-skeleton';

type RoomsBreakdownProps = {
  forecastPending?: boolean;
  grouping: 'room' | 'device';
  categories: readonly RoomCategory[];
  totalAmount: number;
  locale: string;
  onSelectCategory?: (category: RoomCategory) => void;
};

export function RoomsBreakdown({
  grouping,
  categories,
  totalAmount,
  locale,
  onSelectCategory,
  forecastPending = false,
}: RoomsBreakdownProps) {
  const byRoom = grouping === 'room';
  const { t } = useTranslation();
  const breakdown = buildBarBreakdown(categories, (count) =>
    t('now.otherDevices', { count }),
  ).filter(({ value }) => Math.round(value) > 0);
  const formatShare = (value: number) =>
    formatNumber(totalAmount > 0 ? value / totalAmount : 0, locale, {
      style: 'percent',
      maximumFractionDigits: 0,
    });

  return (
    <View className="gap-4">
      <Card>
        <Text size="sm" className="text-muted-foreground">
          {t(byRoom ? 'money.monthByRoom' : 'money.monthByDevice')}
        </Text>
        <Text size="3xl" bold className="text-foreground tabular-nums">
          {`~${formatMoneyShort(totalAmount, locale)}`}
        </Text>
        <StackBar
          segments={breakdown}
          accessibilityLabel={t('stats.rooms.chartSummary', {
            count: categories.length,
            total: formatMoneyShort(totalAmount, locale),
          })}
        />
        <Legend
          items={breakdown.map((item) => ({
            key: item.key,
            label: item.label,
            value: `${formatShare(item.value)} · ~${formatMoneyShort(item.value, locale)}`,
            tone: item.tone,
          }))}
        />
        <Text size="xs" className="text-muted-foreground">
          {t('stats.rooms.estimatedNote')}
        </Text>
      </Card>

      <ListGroup>
        {categories.map((category) => {
          const hasChildren = Boolean(category.children && category.children.length > 0);
          const subtitleParts = [
            hasChildren
              ? t('stats.rooms.devicesCount', { count: category.children?.length ?? 0 })
              : null,
            category.forecastRemaining !== null
              ? t('money.roomForecastRemaining', {
                  money: formatMoneyShort(category.forecastRemaining, locale),
                })
              : null,
          ].filter(Boolean);

          return (
            <ActionRow
              key={category.id}
              testID={`room-row-${category.id}`}
              size="tall"
              leading={
                !hasChildren && category.deviceType ? (
                  <DeviceIcon type={category.deviceType} />
                ) : undefined
              }
              title={category.label}
              subtitle={
                forecastPending ? (
                  <ForecastPending lead={subtitleParts.join(' · ')} />
                ) : (
                  subtitleParts.join(' · ')
                )
              }
              value={
                <View className="items-end">
                  <Text size="md" bold className="text-foreground tabular-nums">
                    {`~${formatMoneyShort(category.value, locale)}`}
                  </Text>
                  <Text size="xs" className="text-muted-foreground tabular-nums">
                    {formatShare(category.value)}
                  </Text>
                </View>
              }
              trailing={onSelectCategory ? undefined : 'chevron'}
              onPress={onSelectCategory ? () => onSelectCategory(category) : undefined}
            />
          );
        })}
      </ListGroup>
    </View>
  );
}

/** A row's second line while the forecast is on its way: what is already known, then the bone. */
