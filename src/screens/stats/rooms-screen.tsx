import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { devicesQuery } from '@/features/devices/queries';
import { Banner } from '@/components/shared/banner';
import { DetailScreen } from '@/components/layout/detail-screen';
import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';
import { PreviewState } from '@/components/states/preview-state';
import { currentBillQuery, deviceForecastsQuery } from '@/features/billing/queries';
import { homeQuery } from '@/features/household/queries';
import { buildRoomSpending, selectRoomDevices } from '@/features/energy/rooms';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { errorMessage } from '@/lib/errors';
import { showSnackbar } from '@/stores/snackbar-store';
import { useLocale } from '@/i18n/use-locale';

import { RoomsSkeleton } from './components/rooms-skeleton';
import { RoomsBreakdown } from './components/rooms-breakdown';
import { RoomDevicesSheet } from './components/room-devices-sheet';
import { homeGuard } from './components/home-guard';
import { sampleRoomSpending } from './preview-data';

export function StatsRoomsScreen() {
  const { t } = useTranslation();
  const locale = useLocale();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

  const home = useQuery(homeQuery());
  const enabled = Boolean(home.data);
  const devices = useQuery({ ...devicesQuery(), select: selectRoomDevices, enabled });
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
    router.push(`/devices/${encodeURIComponent(deviceId)}` as const);
  };

  const renderBody = () => {
    const blocked = homeGuard(home, t('stats.noHome'));
    if (blocked) return blocked;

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
              grouping={sample.byRoom ? 'room' : 'device'}
              categories={sample.categories}
              totalAmount={sample.totalAmount}
              locale={locale}
            />
          </PreviewState>
        ) : (
          <RoomsBreakdown
            grouping={byRoom ? 'room' : 'device'}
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

  return (
    <DetailScreen
      title={t(spending.byRoom ? 'stats.rooms.title' : 'stats.rooms.titleDevice')}
      backLabel={t('stats.back')}
      onBack={() => router.back()}
    >
      {renderBody()}

      <RoomDevicesSheet
        selectedRoom={selectedRoom}
        forecastPending={forecasts.isLoading}
        onClose={() => setSelectedRoomId(null)}
        openDevice={openDevice}
      />
    </DetailScreen>
  );
}
