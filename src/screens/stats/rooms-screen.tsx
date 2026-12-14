import { useQuery } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/shared/banner';
import { DetailHeader } from '@/components/layout/detail-header';
import { DeviceIcon } from '@/components/shared/device-icon';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { SheetHeader } from '@/components/shared/sheet-header';
import { Legend, StackBar, type Tone } from '@/components/charts/stack-bar';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { PreviewState } from '@/components/states/preview-state';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
  ActionsheetScrollView,
} from '@/components/ui/actionsheet';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { currentBillQuery, deviceForecastsQuery } from '@/features/billing/queries';
import { homeQuery } from '@/features/household/queries';
import { roomDevicesQuery } from '@/features/stats/queries';
import { buildRoomSpending, type RoomCategory } from '@/features/stats/rooms';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { errorMessage } from '@/lib/errors';
import { formatMoneyShort, formatNumber } from '@/lib/format';
import { showSnackbar } from '@/stores/snackbar-store';

import { sampleRoomSpending } from './sample';

const TONES: readonly Tone[] = ['primary-strong', 'primary', 'grid', 'neutral'];

function buildBarBreakdown(
  categories: readonly RoomCategory[],
  otherLabel: (count: number) => string,
): { key: string; label: string; value: number; tone: Tone }[] {
  if (categories.length <= 4) {
    return categories.map((c, index) => ({
      key: c.id,
      label: c.label,
      value: c.value,
      tone: TONES[index] ?? 'neutral',
    }));
  }
  const top = categories.slice(0, 3).map((c, index) => ({
    key: c.id,
    label: c.label,
    value: c.value,
    tone: TONES[index],
  }));
  const rest = categories.slice(3);
  const restValue = rest.reduce((sum, c) => sum + c.value, 0);
  const restCount = rest.reduce((sum, c) => sum + (c.children?.length ?? 1), 0);
  return [
    ...top,
    { key: 'other-devices', label: otherLabel(restCount), value: restValue, tone: 'neutral' },
  ];
}

type RoomsBreakdownProps = {
  forecastPending?: boolean;
  byRoom: boolean;
  categories: readonly RoomCategory[];
  totalAmount: number;
  locale: string;
  onSelectCategory?: (category: RoomCategory) => void;
};

function RoomsBreakdown({
  byRoom,
  categories,
  totalAmount,
  locale,
  onSelectCategory,
  forecastPending = false,
}: RoomsBreakdownProps) {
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
            <ListRow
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
function ForecastPending({ lead }: { lead?: string }) {
  return (
    <View className="flex-row items-center gap-2">
      {lead ? (
        <Text size="sm" className="text-muted-foreground">
          {lead}
        </Text>
      ) : null}
      <Skeleton>
        <Bone className="h-5 w-24" />
      </Skeleton>
    </View>
  );
}

function RoomsSkeleton() {
  return (
    <Skeleton className="gap-4">
      <Card>
        <Bone className="h-5 w-40" />
        <Bone className="h-[42px] w-32" />
        <Bone className="h-2.5" />
        <View className="gap-2">
          {[0, 1, 2, 3].map((i) => (
            <View key={i} className="flex-row items-center justify-between gap-2">
              <Bone className="h-5 w-28" />
              <Bone className="h-5 w-20" />
            </View>
          ))}
        </View>
        <Bone className="h-4 w-3/4" />
      </Card>
      <ListGroup>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} className="min-h-16 flex-row items-center gap-3 px-4 py-2">
            <Bone className="size-12 rounded-2xl" />
            <View className="flex-1 gap-1">
              <Bone className="h-6 w-28" />
              <Bone className="h-5 w-40" />
            </View>
            <View className="items-end">
              <Bone className="h-6 w-16" />
              <Bone className="h-4 w-8" />
            </View>
          </View>
        ))}
      </ListGroup>
    </Skeleton>
  );
}

export function StatsRoomsScreen() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

  const home = useQuery(homeQuery());
  const enabled = Boolean(home.data);
  const devices = useQuery({ ...roomDevicesQuery(), enabled });
  const bill = useQuery({ ...currentBillQuery(), enabled });
  const forecasts = useQuery({ ...deviceForecastsQuery(), enabled });
  const queries = [devices, bill];
  const spending = buildRoomSpending(
    devices.data ?? [],
    bill.data ?? undefined,
    forecasts.data?.status === 'available' &&
      (!bill.data || forecasts.data.data.periodEnd === bill.data.periodEnd)
      ? forecasts.data.data.devices
      : [],
  );
  const selectedRoom = spending.categories.find((item) => item.id === selectedRoomId);

  const { refreshing, onRefresh } = usePullRefresh(
    [...queries, forecasts].map((query) => () => query.refetch()),
    {
      onError: () => showSnackbar(t('stats.refreshFailed')),
    },
  );

  const openDevice = (deviceId: string) => {
    setSelectedRoomId(null);
    router.push(`/devices/${encodeURIComponent(deviceId)}` as Href);
  };

  const renderBody = () => {
    if (home.data === null) return <EmptyState title={t('stats.noHome')} />;
    if (!home.data) {
      if (home.isError) {
        return <ErrorState error={home.error} onRetry={() => void home.refetch()} />;
      }
      if (home.fetchStatus === 'paused') return <OfflineState />;
    }

    if (devices.data === undefined || bill.data === undefined) {
      const missing = queries.filter((query) => query.data === undefined);
      const failure = missing.find((query) => query.isError);
      if (failure) {
        return <ErrorState error={failure.error} onRetry={() => void failure.refetch()} />;
      }
      if (missing.some((query) => query.fetchStatus === 'paused')) return <OfflineState />;
      return (
        <View className="px-4 pt-2">
          <RoomsSkeleton />
        </View>
      );
    }

    const { byRoom, categories, totalAmount } = spending;
    const refreshError = queries.find((query) => query.isError)?.error;
    const isEmpty = categories.length === 0 || totalAmount <= 0;
    const sample = isEmpty
      ? sampleRoomSpending({
          bedroom: t('stats.rooms.sample.bedroom'),
          livingRoom: t('stats.rooms.sample.livingRoom'),
          kitchen: t('stats.rooms.sample.kitchen'),
        })
      : null;

    return (
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerClassName="gap-6 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: Math.max(bottom, 24) }}
      >
        {refreshError ? <Banner tone="error">{errorMessage(refreshError, t)}</Banner> : null}
        {forecasts.isError ? (
          <ErrorState
            className="flex-none p-2"
            title={t('money.roomForecastError')}
            error={forecasts.error}
            onRetry={() => void forecasts.refetch()}
          />
        ) : forecasts.data === undefined && forecasts.fetchStatus === 'paused' ? (
          <OfflineState className="flex-none p-2" />
        ) : null}

        {sample ? (
          <PreviewState
            title={t('stats.rooms.emptyTitle')}
            description={t('stats.rooms.emptyDescription')}
          >
            <RoomsBreakdown
              byRoom={sample.byRoom}
              categories={sample.categories}
              totalAmount={sample.totalAmount}
              locale={locale}
            />
          </PreviewState>
        ) : (
          <RoomsBreakdown
            byRoom={byRoom}
            categories={categories}
            totalAmount={totalAmount}
            locale={locale}
            forecastPending={forecasts.isLoading}
            onSelectCategory={(category) => {
              if (category.children && category.children.length > 0) setSelectedRoomId(category.id);
              else openDevice(category.id);
            }}
          />
        )}
      </ScrollView>
    );
  };

  const selectedTotal = selectedRoom?.value ?? 0;

  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader
          title={t(spending.byRoom ? 'stats.rooms.title' : 'stats.rooms.titleDevice')}
          backLabel={t('stats.back')}
          onBack={() => router.back()}
        />
      </View>
      {renderBody()}

      <Actionsheet isOpen={selectedRoom !== undefined} onClose={() => setSelectedRoomId(null)}>
        <ActionsheetBackdrop />
        <ActionsheetContent>
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator />
          </ActionsheetDragIndicatorWrapper>
          {selectedRoom ? (
            <>
              <SheetHeader
                title={selectedRoom.label}
                closeLabel={t('stats.close')}
                onClose={() => setSelectedRoomId(null)}
              />
              <ActionsheetScrollView className="w-full">
                <View className="w-full px-4 pb-6">
                  <ListGroup>
                    {(selectedRoom.children ?? []).map((device) => (
                      <ListRow
                        key={device.id}
                        testID={`room-device-${device.id}`}
                        size="tall"
                        leading={<DeviceIcon type={device.deviceType ?? 'unknown'} />}
                        title={device.label}
                        subtitle={
                          forecasts.isLoading ? (
                            <ForecastPending />
                          ) : device.forecastRemaining !== null ? (
                            t('money.roomForecastRemaining', {
                              money: formatMoneyShort(device.forecastRemaining, locale),
                            })
                          ) : undefined
                        }
                        value={
                          <View className="items-end">
                            <Text size="md" bold className="text-foreground tabular-nums">
                              {`~${formatMoneyShort(device.value, locale)}`}
                            </Text>
                            <Text size="xs" className="text-muted-foreground tabular-nums">
                              {formatNumber(
                                selectedTotal > 0 ? device.value / selectedTotal : 0,
                                locale,
                                { style: 'percent', maximumFractionDigits: 0 },
                              )}
                            </Text>
                          </View>
                        }
                        onPress={() => openDevice(device.id)}
                      />
                    ))}
                  </ListGroup>
                </View>
              </ActionsheetScrollView>
            </>
          ) : null}
        </ActionsheetContent>
      </Actionsheet>
    </View>
  );
}
