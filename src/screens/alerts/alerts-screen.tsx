import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, View } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { RoundIconButton } from '@/components/shared/round-icon-button';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';
import { Button, ButtonText } from '@/components/ui/button';
import { AddIcon, Icon } from '@/components/ui/icon';
import { WappiAvatar } from '@/components/shared/wappi-avatar/wappi-avatar';
import {
  excessMoney,
  rowTitle,
  signalLabel,
  alertCopy,
  alertTime,
  isModelAlert,
} from '@/features/alerts/presentation';
import { AlertSheet } from '@/features/alerts/components/alert-sheet';
import { alertsQuery, watchesQuery } from '@/features/alerts/queries';
import { isWatched } from '@/features/alerts/schemas';
import { currentBillQuery } from '@/features/billing/queries';
import { homeQuery } from '@/features/household/queries';
import type { Home } from '@/features/household/schemas';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { cyclePrice } from '@/lib/pricing';
import { showSnackbar } from '@/stores/snackbar-store';
import { AddWatchSheet } from '@/shell/add-watch-sheet';
import { WatchDetailsSheet } from '@/screens/alerts/components/watch-details-sheet';

import { AlertsPendingBody, AlertRowSkeleton, type Tab } from './components/alerts-pending';
import { AlertsHeader } from './components/alerts-header';
import { WatchList } from './components/watch-list';
import { AlertInboxList } from './components/alert-inbox-list';

function AlertsInbox({
  home,
  initialTab,
  linkedWatch,
}: {
  home: Home;
  initialTab: Tab;
  linkedWatch?: string;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const daily = home.detail === 'daily';
  const canWrite = home.role !== 'viewer';
  // A Wappi watch card links here with its ID: open the Watching tab on it.
  const [tab, setTab] = useState<Tab>(initialTab);
  const [adding, setAdding] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [watchId, setWatchId] = useState<string | null>(linkedWatch ?? null);
  const inbox = useInfiniteQuery(alertsQuery(home.id, daily));
  const pages = inbox.data?.pages;
  const alerts = useMemo(() => pages?.flatMap((page) => page.alerts) ?? [], [pages]);
  const selected = alerts.find((alert) => alert.id === expanded);
  const expandedWatchId =
    selected?.kind === 'watch_hit' || selected?.kind === 'watch_broken'
      ? selected.payload.watch_id
      : undefined;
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
  const selectedWatch =
    (selected?.kind === 'watch_hit' || selected?.kind === 'watch_broken') &&
    watches.data?.filter(isWatched).find(({ id }) => id === selected.payload.watch_id);
  const selectedCopy = selected ? alertCopy(selected, t, locale, daily, bill.data) : null;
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

  return (
    <View className="bg-background flex-1">
      <AlertsHeader
        tab={tab}
        onTabChange={setTab}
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
      {query.data === undefined ? (
        query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : query.fetchStatus === 'paused' ? (
          <OfflineState />
        ) : (
          <AlertsPendingBody tab={tab} canWrite={canWrite} />
        )
      ) : tab === 'inbox' ? (
        <AlertInboxList
          alerts={alerts}
          daily={daily}
          bill={bill.data}
          onSelect={setExpanded}
          refreshControl={refreshControl}
          onEndReached={() => {
            if (!inbox.isFetchNextPageError) loadMore();
          }}
          header={cachedBanner ?? undefined}
          empty={
            inbox.hasNextPage ? undefined : (
              <EmptyState
                title={t('alerts.emptyInbox')}
                art={<WappiAvatar state="playful" size={96} />}
              >
                {addButton}
              </EmptyState>
            )
          }
          footer={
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
        />
      ) : (
        <WatchList
          refreshControl={refreshControl}
          cachedBanner={cachedBanner}
          visibleWatches={visibleWatches}
          setWatchId={setWatchId}
          addButton={addButton}
          canWrite={canWrite}
          price={price}
        />
      )}
      {adding && canWrite ? <AddWatchSheet home={home} onClose={() => setAdding(false)} /> : null}
      {selected && selectedCopy ? (
        <AlertSheet
          alert={selected}
          title={rowTitle(selected, selectedCopy.title, t)}
          meta={[
            isModelAlert(selected) && signalLabel(selected, t),
            daily ? '' : alertTime(selected.ts, locale),
            excessMoney(selected, locale),
          ]
            .filter(Boolean)
            .join(' · ')}
          body={selectedCopy.body}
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
          granularity={daily ? 'daily' : 'hourly'}
          price={price}
          access={canWrite ? 'manage' : 'view'}
          onClose={() => setWatchId(null)}
        />
      ) : null}
    </View>
  );
}

export function AlertsScreen({ linkedWatch }: { linkedWatch?: string }) {
  const home = useQuery(homeQuery());
  // Kept here too, so a tab picked while the home loads stays picked.
  const [tab, setTab] = useState<Tab>(linkedWatch ? 'watching' : 'inbox');
  if (home.data)
    return (
      <AlertsInbox key={home.data.id} home={home.data} initialTab={tab} linkedWatch={linkedWatch} />
    );
  if (home.isError) return <ErrorState error={home.error} onRetry={() => void home.refetch()} />;
  if (home.fetchStatus === 'paused') return <OfflineState />;
  return (
    <View className="bg-background flex-1">
      <AlertsHeader tab={tab} onTabChange={setTab} />
      <AlertsPendingBody tab={tab} canWrite={false} />
    </View>
  );
}
