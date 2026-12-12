import { FlashList } from '@shopify/flash-list';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DetailHeader } from '@/components/detail-header';
import { ListGroup } from '@/components/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { Text } from '@/components/ui/text';
import { useVietnamDay } from '@/features/billing/hooks/use-billing-day';
import { devicesQuery } from '@/features/devices/queries';
import { activityByHour, type ActivityHour } from '@/features/energy/activity';
import { activityQuery } from '@/features/energy/queries';
import { homeQuery } from '@/features/household/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { formatNumber, formatVnDayLabel, vnDayKey } from '@/lib/format';
import { ActivityRunRow, deviceTypes } from '@/screens/now/activity-list';
import { showSnackbar } from '@/stores/snackbar-store';

/** The last 24 hours of runs, one group per hour, newest first. */
export function ActivityScreen() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const { bottom } = useSafeAreaInsets();
  const home = useQuery(homeQuery());
  const id = home.data?.id ?? '';
  const daily = home.data?.detail === 'daily';
  const activity = useQuery({ ...activityQuery(id), enabled: Boolean(id) && !daily });
  const devices = useQuery({ ...devicesQuery(), enabled: Boolean(id) });
  const refresh = usePullRefresh([() => activity.refetch()], {
    onError: () => showSnackbar(t('money.refreshFailed')),
  });
  const types = deviceTypes(devices.data ?? []);
  const today = useVietnamDay();

  const hourLabel = (hour: number) => {
    const time = formatVnDayLabel(hour, locale, { hour: '2-digit', minute: '2-digit' });
    return vnDayKey(hour) === today ? time : t('now.yesterdayHour', { time });
  };

  const body = () => {
    const failed = [home, activity].find((query) => query.data === undefined && query.isError);
    if (failed) return <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />;
    if (daily || activity.data?.length === 0) return <EmptyState title={t('now.noActivity')} />;
    if (!activity.data) {
      return [home, activity].some((query) => query.fetchStatus === 'paused') ? (
        <OfflineState />
      ) : (
        <LoadingState />
      );
    }
    return (
      <FlashList
        data={activityByHour(activity.data)}
        keyExtractor={(group: ActivityHour) => String(group.hour)}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: bottom + 16 }}
        refreshControl={<RefreshControl {...refresh} />}
        renderItem={({ item }) => (
          <View className="gap-2 pt-3">
            <View className="flex-row items-baseline justify-between px-2">
              <Text size="sm" bold accessibilityRole="header" className="text-foreground">
                {hourLabel(item.hour)}
              </Text>
              <Text size="sm" className="text-muted-foreground">
                {t('now.hourRuns', {
                  count: item.runs.length,
                  kwh: t('plan.kwh', {
                    kwh: formatNumber(item.kwh, locale, { maximumFractionDigits: 2 }),
                  }),
                })}
              </Text>
            </View>
            <ListGroup>
              {item.runs.map((run) => (
                <ActivityRunRow
                  key={`${run.device}.${run.start}`}
                  run={run}
                  type={types.get(run.device) ?? 'unknown'}
                />
              ))}
            </ListGroup>
          </View>
        )}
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
