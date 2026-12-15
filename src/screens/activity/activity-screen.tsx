import { useCallback, useMemo } from 'react';
import { FlashList } from '@shopify/flash-list';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { deviceTypes } from '@/features/devices/device-helpers';
import { DetailHeader } from '@/components/layout/detail-header';
import { ListGroup, RowChevron } from '@/components/shared/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { useVietnamDay } from '@/hooks/use-vietnam-day';
import { devicesQuery } from '@/features/devices/queries';
import { activityByHour, type ActivityHour } from '@/features/energy/activity';
import { activityQuery } from '@/features/energy/queries';
import { homeQuery } from '@/features/household/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { showSnackbar } from '@/stores/snackbar-store';

import { ActivityHourRow } from './components/activity-hour-row';

const hourKey = (group: ActivityHour) => String(group.hour);

/** One hour group: its heading, then `ActivityRunRow`s. */
function ActivityHourSkeleton() {
  return (
    <View className="gap-2 px-4 pt-3">
      <Skeleton className="flex-row items-center justify-between px-2">
        <Bone className="h-5 w-16" />
        <Bone className="h-5 w-28" />
      </Skeleton>
      <ListGroup>
        {[0, 1, 2].map((row) => (
          <View key={row} className="min-h-14 flex-row items-center gap-3 px-4 py-2">
            <Skeleton className="flex-1 flex-row items-center gap-3">
              <Bone className="size-12 rounded-2xl" />
              <View className="flex-1 gap-1">
                <Bone className="h-6 w-32" />
                <Bone className="h-5 w-24" />
              </View>
              <Bone className="h-6 w-12" />
            </Skeleton>
            <RowChevron />
          </View>
        ))}
      </ListGroup>
    </View>
  );
}

/** The last 24 hours of runs, one group per hour, newest first. */
export function ActivityScreen() {
  const { t } = useTranslation();
  const { bottom } = useSafeAreaInsets();
  const home = useQuery(homeQuery());
  const id = home.data?.id ?? '';
  const daily = home.data?.detail === 'daily';
  const activity = useQuery({ ...activityQuery(id), enabled: Boolean(id) && !daily });
  const devices = useQuery({ ...devicesQuery(), enabled: Boolean(id) });
  const refresh = usePullRefresh([() => activity.refetch()], {
    onError: () => showSnackbar(t('errors.refreshFailed')),
  });
  const deviceData = devices.data;
  const types = useMemo(() => deviceTypes(deviceData ?? []), [deviceData]);
  const runs = activity.data;
  const groups = useMemo(() => (runs ? activityByHour(runs) : []), [runs]);
  const today = useVietnamDay();
  const contentContainerStyle = useMemo(
    () => ({ paddingHorizontal: 16, paddingBottom: bottom + 16 }),
    [bottom],
  );
  const renderItem = useCallback(
    ({ item }: { item: ActivityHour }) => (
      <ActivityHourRow item={item} types={types} today={today} />
    ),
    [today, types],
  );

  const body = () => {
    const failed = [home, activity].find((query) => query.data === undefined && query.isError);
    if (failed) return <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />;
    if (daily || activity.data?.length === 0) return <EmptyState title={t('now.noActivity')} />;
    if (!activity.data) {
      return [home, activity].some((query) => query.fetchStatus === 'paused') ? (
        <OfflineState />
      ) : (
        <ActivityHourSkeleton />
      );
    }
    return (
      <FlashList
        data={groups}
        keyExtractor={hourKey}
        contentContainerStyle={contentContainerStyle}
        refreshControl={<RefreshControl {...refresh} />}
        renderItem={renderItem}
      />
    );
  };

  return (
    <View className="bg-background flex-1">
      <View className="px-4">
        <DetailHeader
          title={t('now.activity24')}
          backLabel={t('now.back')}
          onBack={() => router.back()}
        />
      </View>
      {body()}
    </View>
  );
}
