import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, SectionList, View } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { DetailHeader } from '@/components/layout/detail-header';
import { DeviceIcon } from '@/components/shared/device-icon';
import { ListGroup, ListRow, RowChevron } from '@/components/shared/list-group';
import { RoundIconButton } from '@/components/shared/round-icon-button';
import { SegmentedControl } from '@/components/shared/segmented-control';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Button, ButtonText } from '@/components/ui/button';
import { AddIcon, Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { WappiAvatar } from '@/features/copilot/components/wappi-avatar';
import {
  AlertSheet,
  excessMoney,
  rowTitle,
  signalLabel,
} from '@/features/alerts/components/alert-sheet';
import {
  alertCopy,
  alertTime,
  groupAlerts,
  isModelAlert,
  watchReading,
} from '@/features/alerts/presentation';
import { alertsQuery, watchesQuery } from '@/features/alerts/queries';
import { isWatched, type Watch } from '@/features/alerts/schemas';
import { currentBillQuery } from '@/features/billing/queries';
import { homeQuery } from '@/features/household/queries';
import type { Home } from '@/features/household/schemas';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { formatVnDayLabel } from '@/lib/format';
import { cyclePrice } from '@/lib/pricing';
import { showSnackbar } from '@/stores/snackbar-store';

import { AddWatchSheet } from '@/shell/add-watch-sheet';
import { WatchDetailsSheet } from '@/screens/alerts/components/watch-details-sheet';

const watchPeriods: Record<string, 'day' | 'cycle' | 'hour' | 'run'> = {
  today_kwh: 'day',
  device_kwh_today: 'day',
  bill_vnd: 'cycle',
  bill_kwh: 'cycle',
  forecast_vnd: 'cycle',
  power_w: 'hour',
  sql: 'day',
  device_on: 'run',
  device_off: 'run',
  device_run_min: 'run',
  device_power_w: 'run',
};

const homeAlertIcons = ['tier_near', 'usage_anomaly', 'standby_high', 'unexplained_load'];

type Tab = 'inbox' | 'watching';

function AlertsTabs({ value, onChange }: { value: Tab; onChange: (tab: Tab) => void }) {
  const { t } = useTranslation();
  return (
    <SegmentedControl
      value={value}
      onChange={onChange}
      options={[
        { value: 'inbox', label: t('alerts.inbox') },
        { value: 'watching', label: t('alerts.watching') },
      ]}
    />
  );
}

/** One alert: its own group, a device tile and two lines. */
function AlertRowSkeleton() {
  return (
    <ListGroup>
      <View className="min-h-14 flex-row items-center gap-3 px-4 py-2">
        <Skeleton className="flex-1 flex-row items-center gap-3">
          <Bone className="size-12 rounded-2xl" />
          <View className="flex-1 gap-1">
            <Bone className="h-6 w-40" />
            <Bone className="h-5 w-24" />
          </View>
        </Skeleton>
        <RowChevron />
      </View>
    </ListGroup>
  );
}

/** The day heading and alert rows of the inbox, or the watch rows and the link under them. */
function AlertsPendingBody({ tab, canWrite }: { tab: Tab; canWrite: boolean }) {
  const { t } = useTranslation();
  return tab === 'inbox' ? (
    <View className="gap-2 px-4">
      <Skeleton className="pt-2">
        <Bone className="h-5 w-32" />
      </Skeleton>
      <AlertRowSkeleton />
      <AlertRowSkeleton />
      <AlertRowSkeleton />
    </View>
  ) : (
    <View className="gap-3 px-4">
      <ListGroup>
        {[0, 1, 2].map((row) => (
          <View key={row} className="min-h-14 flex-row items-center gap-3 px-4 py-2">
            <Skeleton className="flex-1 flex-row items-center gap-3">
              <View className="flex-1 gap-1">
                <Bone className="h-6 w-36" />
                <Bone className="h-5 w-44" />
              </View>
              <Bone className="h-6 w-20" />
            </Skeleton>
            <RowChevron />
          </View>
        ))}
      </ListGroup>
      {canWrite ? (
        <ListGroup>
          <ListRow
            title={t('alerts.automatic')}
            onPress={() => router.push('/settings/notifications')}
          />
        </ListGroup>
      ) : null}
    </View>
  );
}

function AlertsInbox({ home, initialTab }: { home: Home; initialTab: Tab }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const daily = home.detail === 'daily';
  const canWrite = home.role !== 'viewer';
  // A Wappi watch card links here with its ID: open the Watching tab on it.
  const { watch: linked } = useLocalSearchParams<{ watch?: string }>();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [adding, setAdding] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [watchId, setWatchId] = useState<string | null>(linked ?? null);
  const inbox = useInfiniteQuery(alertsQuery(home.id, daily));
  const expandedWatchId = inbox.data?.pages
    .flatMap((page) => page.alerts)
    .find(
      (alert) =>
        alert.id === expanded && (alert.kind === 'watch_hit' || alert.kind === 'watch_broken'),
    )?.payload.watch_id;
  const watches = useQuery({
    ...watchesQuery(home.id),
    enabled: tab === 'watching' || typeof expandedWatchId === 'string',
  });
  const bill = useQuery(currentBillQuery());
  const price = cyclePrice(bill.data);
  const query = tab === 'inbox' ? inbox : watches;
  const refresh = usePullRefresh(() => query.refetch(), {
    onError: () => showSnackbar(t('alerts.reload')),
  });
  const refreshControl = (
    <RefreshControl refreshing={refresh.refreshing} onRefresh={refresh.onRefresh} />
  );
  const selected = inbox.data?.pages
    .flatMap((page) => page.alerts)
    .find((alert) => alert.id === expanded);
  const selectedWatch =
    (selected?.kind === 'watch_hit' || selected?.kind === 'watch_broken') &&
    watches.data?.filter(isWatched).find(({ id }) => id === selected.payload.watch_id);
  const selectedDevice = selected?.device;
  const visibleWatches = (watches.data ?? []).filter(isWatched);
  const watch = visibleWatches.find((item) => item.id === watchId);
  const loadMore = () => {
    if (inbox.hasNextPage && !inbox.isFetching) void inbox.fetchNextPage();
  };
  const addButton = canWrite ? (
    <Button onPress={() => setAdding(true)}>
      <ButtonText>{t('alerts.setAlert')}</ButtonText>
    </Button>
  ) : null;
  const cachedBanner = query.isRefetchError ? (
    <Banner tone="error">{t('alerts.loadFailed')}</Banner>
  ) : query.fetchStatus === 'paused' ? (
    <Banner tone="info">
      {t('alerts.offline', { time: alertTime(query.dataUpdatedAt, locale) })}
    </Banner>
  ) : null;
  const watchSubtitle = (item: Watch) => {
    const value = watchReading(item, locale, price).threshold;
    const event = item.metric === 'device_on' || item.metric === 'device_off';
    return [
      event
        ? t(item.metric === 'device_on' ? 'alerts.device.on' : 'alerts.device.off')
        : t(`alerts.watch.condition.${item.op}`, { value }),
      item.repeat && watchPeriods[item.metric]
        ? t(`alerts.watch.repeat.${watchPeriods[item.metric]}`)
        : null,
    ]
      .filter(Boolean)
      .join(' · ');
  };

  return (
    <View className="bg-background flex-1">
      <View className="gap-2 px-4 pb-2">
        <DetailHeader
          title={t('alerts.title')}
          backLabel={t('alerts.back')}
          onBack={() => router.back()}
          trailing={
            canWrite ? (
              <RoundIconButton
                accessibilityLabel={t('alerts.add.title')}
                onPress={() => setAdding(true)}
              >
                <Icon as={AddIcon} size="xl" />
              </RoundIconButton>
            ) : undefined
          }
        />
        <AlertsTabs value={tab} onChange={setTab} />
      </View>
      {query.data === undefined ? (
        query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : query.fetchStatus === 'paused' ? (
          <OfflineState />
        ) : (
          <AlertsPendingBody tab={tab} canWrite={canWrite} />
        )
      ) : tab === 'inbox' ? (
        <SectionList
          key="inbox"
          sections={groupAlerts(inbox.data?.pages.flatMap((page) => page.alerts) ?? [])}
          extraData={bill.dataUpdatedAt}
          keyExtractor={(item) => item.id}
          stickySectionHeadersEnabled={false}
          contentContainerClassName="gap-2 px-4 pb-8"
          refreshControl={refreshControl}
          onEndReached={() => {
            if (!inbox.isFetchNextPageError) loadMore();
          }}
          onEndReachedThreshold={0.35}
          ListHeaderComponent={cachedBanner ?? undefined}
          ListEmptyComponent={
            inbox.hasNextPage ? undefined : (
              <EmptyState
                title={t('alerts.emptyInbox')}
                art={<WappiAvatar state="playful" size={96} />}
              >
                {addButton}
              </EmptyState>
            )
          }
          ListFooterComponent={
            inbox.isFetchingNextPage ? (
              <AlertRowSkeleton />
            ) : inbox.hasNextPage ? (
              <Button variant="outline" onPress={loadMore}>
                <ButtonText>
                  {t(inbox.isFetchNextPageError ? 'errors.retry' : 'alerts.more')}
                </ButtonText>
              </Button>
            ) : undefined
          }
          renderSectionHeader={({ section }) => (
            <Text size="sm" bold className="text-muted-foreground pt-2" accessibilityRole="header">
              {formatVnDayLabel(section.title, locale, {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
              {section.resolved ? ` · ${t('alerts.resolved')}` : ''}
            </Text>
          )}
          renderItem={({ item }) => {
            const copy = alertCopy(item, t, locale, daily, bill.data);
            const unread = item.status === 'open';
            const resolved = item.status === 'resolved';
            const time = daily ? undefined : alertTime(item.ts, locale);
            const iconType =
              item.device?.type ?? (homeAlertIcons.includes(item.kind) ? item.kind : 'alert');
            return (
              <ListGroup>
                <ListRow
                  title={rowTitle(item, copy.title, t)}
                  subtitle={[isModelAlert(item) && signalLabel(item, t), time]
                    .filter(Boolean)
                    .join(' · ')}
                  subtitleLines={1}
                  value={excessMoney(item, locale)}
                  accessibilityLabel={[copy.title, time, unread && t('alerts.unread')]
                    .concat(resolved ? t('alerts.resolved') : '')
                    .filter(Boolean)
                    .join(', ')}
                  onPress={() => setExpanded(item.id)}
                  leading={<DeviceIcon type={iconType} />}
                  trailing={
                    unread ? <View className="bg-primary size-2 rounded-full" /> : 'chevron'
                  }
                />
              </ListGroup>
            );
          }}
        />
      ) : (
        <ScrollView contentContainerClassName="gap-3 px-4 pb-8" refreshControl={refreshControl}>
          {cachedBanner}
          {visibleWatches.length ? (
            <ListGroup>
              {visibleWatches.map((item) => (
                <ListRow
                  key={item.id}
                  title={item.label}
                  subtitle={watchSubtitle(item)}
                  value={
                    <Badge variant={item.status === 'broken' ? 'warning' : 'success'}>
                      <BadgeText>{t(`alerts.watch.status.${item.status}`)}</BadgeText>
                    </Badge>
                  }
                  onPress={() => setWatchId(item.id)}
                />
              ))}
            </ListGroup>
          ) : (
            <EmptyState
              title={t('alerts.emptyWatches')}
              art={<WappiAvatar state="playful" size={96} />}
            >
              {addButton}
              <Button variant="link" onPress={() => router.push('/wappi')}>
                <ButtonText>{t('alerts.askWappi')}</ButtonText>
              </Button>
            </EmptyState>
          )}
          {canWrite ? (
            <ListGroup>
              <ListRow
                title={t('alerts.automatic')}
                onPress={() => router.push('/settings/notifications')}
              />
            </ListGroup>
          ) : null}
        </ScrollView>
      )}
      {adding && canWrite ? <AddWatchSheet home={home} onClose={() => setAdding(false)} /> : null}
      {selected ? (
        <AlertSheet
          alert={selected}
          title={rowTitle(selected, alertCopy(selected, t, locale, daily, bill.data).title, t)}
          meta={[
            isModelAlert(selected) && signalLabel(selected, t),
            daily ? '' : alertTime(selected.ts, locale),
            excessMoney(selected, locale),
          ]
            .filter(Boolean)
            .join(' · ')}
          body={alertCopy(selected, t, locale, daily, bill.data).body}
          homeId={home.id}
          canWrite={canWrite}
          onClose={() => setExpanded(null)}
        >
          {selectedDevice ? (
            <Button
              variant="link"
              onPress={() => {
                setExpanded(null);
                router.push({ pathname: '/devices/[id]', params: { id: selectedDevice.id } });
              }}
            >
              <ButtonText>{t('alerts.viewDevice')}</ButtonText>
            </Button>
          ) : null}
          {selectedWatch ? (
            <Button
              variant="link"
              onPress={() => {
                setExpanded(null);
                setWatchId(selectedWatch.id);
              }}
            >
              <ButtonText>{t('alerts.viewWatch')}</ButtonText>
            </Button>
          ) : null}
        </AlertSheet>
      ) : null}
      {watch ? (
        <WatchDetailsSheet
          watch={watch}
          homeId={home.id}
          daily={daily}
          price={price}
          canWrite={canWrite}
          onClose={() => setWatchId(null)}
        />
      ) : null}
    </View>
  );
}

export default function AlertsScreen() {
  const { t } = useTranslation();
  const home = useQuery(homeQuery());
  const { watch: linked } = useLocalSearchParams<{ watch?: string }>();
  // Kept here too, so a tab picked while the home loads stays picked.
  const [tab, setTab] = useState<Tab>(linked ? 'watching' : 'inbox');
  if (home.data) return <AlertsInbox key={home.data.id} home={home.data} initialTab={tab} />;
  if (home.isError) return <ErrorState error={home.error} onRetry={() => void home.refetch()} />;
  if (home.fetchStatus === 'paused') return <OfflineState />;
  return (
    <View className="bg-background flex-1">
      <View className="gap-2 px-4 pb-2">
        <DetailHeader
          title={t('alerts.title')}
          backLabel={t('alerts.back')}
          onBack={() => router.back()}
        />
        <AlertsTabs value={tab} onChange={setTab} />
      </View>
      <AlertsPendingBody tab={tab} canWrite={false} />
    </View>
  );
}
