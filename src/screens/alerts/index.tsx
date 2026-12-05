import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert as NativeAlert, ScrollView, View } from 'react-native';

import { DetailHeader } from '@/components/detail-header';
import { RoundIconButton } from '@/components/round-icon-button';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { Button, ButtonText } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import {
  AddIcon,
  AlertCircleIcon,
  BellIcon,
  CloseIcon,
  Icon,
  ArrowUpIcon,
} from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { AlertDetail } from '@/features/alerts/components/alert-detail';
import {
  useAlertFeedback,
  useCancelWatch,
  useMarkSeen,
} from '@/features/alerts/hooks/use-alert-mutations';
import { alertsQuery } from '@/features/alerts/queries';
import type { Alert, Watch } from '@/features/alerts/schemas';
import { homeQuery } from '@/features/household/queries';
import { MOCK_NOW } from '@/lib/mock';
import { NoHome } from '@/screens/no-home';

const alertIcons = { anomaly: AlertCircleIcon, tier: ArrowUpIcon, threshold: BellIcon };

function AlertRow({ alert, onPress }: { alert: Alert; onPress: () => void }) {
  const { t } = useTranslation();
  const minutes = Math.max(0, Math.floor((MOCK_NOW.getTime() - Date.parse(alert.at)) / 60_000));
  const time =
    minutes >= 1440
      ? t('alerts.daysAgo', { count: Math.floor(minutes / 1440) })
      : minutes >= 60
        ? t('alerts.hoursAgo', { count: Math.floor(minutes / 60) })
        : minutes > 0
          ? t('alerts.minutesAgo', { count: minutes })
          : t('alerts.justNow');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        alert.seen ? `${alert.title}. ${time}` : t('alerts.unread', { title: alert.title, time })
      }
      className="min-h-12 flex-row items-center gap-3 rounded-2xl px-3 py-2 data-[active=true]:bg-accent"
      onPress={onPress}
    >
      <View className="bg-secondary size-12 items-center justify-center rounded-full">
        <Icon as={alertIcons[alert.kind]} size="xl" className="text-primary-strong" />
      </View>
      <View className="min-w-0 flex-1 gap-1">
        <Text bold numberOfLines={1}>
          {alert.title}
        </Text>
        <Text size="sm" className="text-muted-foreground">
          {time}
        </Text>
      </View>
      {!alert.seen && <View className="bg-destructive size-2 rounded-full" />}
    </Pressable>
  );
}

export function Alerts() {
  const { t } = useTranslation();
  const home = useQuery(homeQuery());
  const feed = useQuery({ ...alertsQuery(), enabled: !!home.data });
  const { mutate: markSeen } = useMarkSeen();
  const { mutate: giveFeedback } = useAlertFeedback();
  const { mutate: cancelWatch } = useCancelWatch();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = feed.data?.alerts.find((alert) => alert.id === selectedId);
  const selectedDeviceId = selected?.deviceId;
  const canWrite = !!home.data && home.data.role !== 'viewer';
  const failed = home.isError ? home : feed.isError ? feed : null;

  function openAlert(alert: Alert) {
    setSelectedId(alert.id);
    if (canWrite && !alert.seen) markSeen(alert.id);
  }

  function confirmCancellation(watch: Watch) {
    NativeAlert.alert(t('alerts.cancelWatch'), watch.label, [
      { text: t('alerts.keepWatch'), style: 'cancel' },
      { text: t('alerts.cancelWatch'), style: 'destructive', onPress: () => cancelWatch(watch.id) },
    ]);
  }

  function openDevice(id: string) {
    setSelectedId(null);
    router.push({ pathname: '/devices/[id]', params: { id } });
  }

  function renderFeed() {
    if (home.data === null) return <NoHome />;
    if (!home.data || !feed.data) {
      if (failed) return <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />;
      if (home.isPaused || feed.isPaused) return <OfflineState />;
      return <LoadingState />;
    }

    return (
      <ScrollView contentContainerClassName="gap-4 pt-4 pb-safe-offset-4">
        {failed && (
          <ErrorState
            error={failed.error}
            onRetry={() => void failed.refetch()}
            className="flex-none"
          />
        )}
        {feed.data.alerts.length ? (
          <View className="bg-card overflow-hidden rounded-3xl">
            {feed.data.alerts.map((alert) => (
              <AlertRow key={alert.id} alert={alert} onPress={() => openAlert(alert)} />
            ))}
          </View>
        ) : (
          <EmptyState title={t('alerts.empty')} className="flex-none">
            <Button variant="outline" onPress={() => router.push('/wappi')}>
              <ButtonText>{t('alerts.askWappi')}</ButtonText>
            </Button>
          </EmptyState>
        )}
        {feed.data.watches.length > 0 && (
          <View className="gap-2">
            <Heading
              size="xs"
              accessibilityRole="header"
              className="text-muted-foreground uppercase"
            >
              {t('alerts.watching')}
            </Heading>
            <View className="bg-card overflow-hidden rounded-3xl">
              {feed.data.watches.map((watch) => (
                <View key={watch.id} className="min-h-12 flex-row items-center gap-2 px-3 py-2">
                  <Icon as={BellIcon} size="lg" className="text-muted-foreground" />
                  <View className="min-w-0 flex-1">
                    <Text numberOfLines={1}>{watch.label}</Text>
                    {watch.status === 'broken' && (
                      <Text size="sm" className="text-muted-foreground">
                        {t('alerts.broken')}
                      </Text>
                    )}
                  </View>
                  {canWrite && (
                    <RoundIconButton
                      accessibilityLabel={t('alerts.cancelWatchNamed', { name: watch.label })}
                      onPress={() => confirmCancellation(watch)}
                    >
                      <Icon as={CloseIcon} size="lg" />
                    </RoundIconButton>
                  )}
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    );
  }

  return (
    <View className="bg-background flex-1 px-4">
      <DetailHeader
        title={t('alerts.title')}
        backLabel={t('alerts.back')}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        trailing={
          canWrite ? (
            <RoundIconButton
              accessibilityLabel={t('alerts.add')}
              onPress={() => router.push('/alerts/new')}
            >
              <Icon as={AddIcon} size="xl" />
            </RoundIconButton>
          ) : undefined
        }
      />
      {renderFeed()}
      {selected && home.data && (
        <AlertDetail
          alert={selected}
          onClose={() => setSelectedId(null)}
          onOpenDevice={selectedDeviceId ? () => openDevice(selectedDeviceId) : undefined}
          onFeedback={
            canWrite && selected.kind === 'anomaly'
              ? (feedback) => giveFeedback({ id: selected.id, feedback })
              : undefined
          }
        />
      )}
    </View>
  );
}
