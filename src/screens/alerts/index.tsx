import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, SectionList, View } from 'react-native';

import { Banner } from '@/components/banner';
import { DetailHeader } from '@/components/detail-header';
import { DeviceIcon } from '@/components/device-icon';
import { ListGroup, ListRow } from '@/components/list-group';
import { RoundIconButton } from '@/components/round-icon-button';
import { SegmentedControl } from '@/components/segmented-control';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Button, ButtonText } from '@/components/ui/button';
import { AddIcon, Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { WappiAvatar } from '@/features/copilot/components/wappi-avatar';
import { AlertFeedback } from '@/features/alerts/components/alert-feedback';
import { useMarkSeen } from '@/features/alerts/hooks/use-alert-mutations';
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

import { AddWatchSheet } from './add-watch-sheet';
import { WatchDetailsSheet } from './watch-details-sheet';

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

function AlertsInbox({ home }: { home: Home }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const daily = home.detail === 'daily';
  const canWrite = home.role !== 'viewer';
  // A Wappi watch card links here with its ID: open the Watching tab on it.
  const { watch: linked } = useLocalSearchParams<{ watch?: string }>();
  const [tab, setTab] = useState<'inbox' | 'watching'>(linked ? 'watching' : 'inbox');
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
  const seen = useMarkSeen(home.id);
  const query = tab === 'inbox' ? inbox : watches;
  const refresh = usePullRefresh(() => query.refetch(), {
    onError: () => showSnackbar(t('alerts.reload')),
  });
  const refreshControl = (
    <RefreshControl refreshing={refresh.refreshing} onRefresh={refresh.onRefresh} />
  );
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
        <SegmentedControl
          value={tab}
          onChange={setTab}
          options={[
            { value: 'inbox', label: t('alerts.inbox') },
            { value: 'watching', label: t('alerts.watching') },
          ]}
        />
      </View>
      {query.data === undefined ? (
        query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : query.fetchStatus === 'paused' ? (
          <OfflineState />
        ) : (
          <LoadingState />
        )
      ) : tab === 'inbox' ? (
        <SectionList
          key="inbox"
          sections={groupAlerts(inbox.data?.pages.flatMap((page) => page.alerts) ?? [])}
          extraData={`${expanded ?? ''}:${watches.dataUpdatedAt}:${bill.dataUpdatedAt}:${seen.isPending}`}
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
              <LoadingState className="flex-none p-2" />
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
            </Text>
          )}
          renderItem={({ item }) => {
            const copy = alertCopy(item, t, locale, daily, bill.data);
            const model = isModelAlert(item);
            const time = daily ? undefined : alertTime(item.ts, locale);
            const unread = item.status === 'open';
            const resolved = item.status === 'resolved';
            const isExpanded = expanded === item.id;
            const device = item.device;
            const linkedWatch =
              (item.kind === 'watch_hit' || item.kind === 'watch_broken') &&
              visibleWatches.find(({ id }) => id === item.payload.watch_id);
            const warning = item.severity !== 'info';
            const iconType =
              item.device?.type ?? (homeAlertIcons.includes(item.kind) ? item.kind : 'alert');
            return (
              <View className="bg-card overflow-hidden rounded-3xl">
                <ListRow
                  title={copy.title}
                  subtitle={time}
                  accessibilityLabel={[copy.title, time, unread && t('alerts.unread')]
                    .concat(resolved ? t('alerts.resolved') : '')
                    .filter(Boolean)
                    .join(', ')}
                  onPress={() => setExpanded(isExpanded ? null : item.id)}
                  leading={
                    <View className={warning ? 'border-warning rounded-2xl border' : 'rounded-2xl'}>
                      <DeviceIcon type={iconType} />
                    </View>
                  }
                  trailing={
                    unread ? (
                      <View className="bg-primary size-2 rounded-full" />
                    ) : resolved ? (
                      <Badge>
                        <BadgeText>{t('alerts.resolved')}</BadgeText>
                      </Badge>
                    ) : (
                      'chevron'
                    )
                  }
                />
                {model || isExpanded ? (
                  <View className="gap-2 px-4 pb-3">
                    <Text size="sm" className="text-muted-foreground">
                      {copy.body}
                    </Text>
                    {model ? (
                      <AlertFeedback alert={item} homeId={home.id} canWrite={canWrite} />
                    ) : null}
                    {isExpanded ? (
                      <View className="flex-row flex-wrap gap-2">
                        {canWrite && unread ? (
                          <Button
                            size="sm"
                            variant="outline"
                            isDisabled={seen.isPending}
                            onPress={() =>
                              seen.mutate(item.id, {
                                onError: () => showSnackbar(t('alerts.writeFailed')),
                              })
                            }
                          >
                            <ButtonText>{t('alerts.markSeen')}</ButtonText>
                          </Button>
                        ) : null}
                        {device ? (
                          <Button
                            size="sm"
                            variant="link"
                            onPress={() =>
                              router.push({ pathname: '/devices/[id]', params: { id: device.id } })
                            }
                          >
                            <ButtonText>{t('alerts.viewDevice')}</ButtonText>
                          </Button>
                        ) : null}
                        {linkedWatch ? (
                          <Button
                            size="sm"
                            variant="link"
                            onPress={() => setWatchId(linkedWatch.id)}
                          >
                            <ButtonText>{t('alerts.viewWatch')}</ButtonText>
                          </Button>
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>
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
  const home = useQuery(homeQuery());
  if (home.data) return <AlertsInbox key={home.data.id} home={home.data} />;
  if (home.isError) return <ErrorState error={home.error} onRetry={() => void home.refetch()} />;
  if (home.fetchStatus === 'paused') return <OfflineState />;
  return <LoadingState />;
}
