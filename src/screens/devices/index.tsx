import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { Banner } from '@/components/banner';
import { DeviceIcon } from '@/components/device-icon';
import { ListGroup, ListRow } from '@/components/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { Input, InputField } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { currentBillQuery } from '@/features/billing/queries';
import { formatVnTime } from '@/features/devices/power-runs';
import {
  deviceShare,
  filterDevices,
  isUnmatchedDevice,
  sortDevicesForList,
} from '@/features/devices/pricing';
import { devicesQuery } from '@/features/devices/queries';
import { homeQuery } from '@/features/household/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { errorMessage } from '@/lib/errors';
import { formatMoneyShort, formatNumber } from '@/lib/format';
import { pricePerKwh } from '@/lib/pricing';
import { AppHeader } from '@/screens/app-header';
import { showSnackbar } from '@/stores/snackbar-store';
import { useTabBarStore } from '@/stores/tab-bar-store';

export function DevicesScreen() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const [search, setSearch] = useState('');
  const tabBarInset = useTabBarInset();
  const reportScroll = useTabBarStore((s) => s.scrolled);

  const home = useQuery(homeQuery());
  const hasHome = Boolean(home.data);
  const devices = useQuery({ ...devicesQuery(), enabled: hasHome });
  const bill = useQuery({ ...currentBillQuery(), enabled: hasHome });

  const queries = [home, devices];
  const failed = queries.filter((query) => query.isError);
  const retry = () => {
    for (const query of failed) void query.refetch();
  };

  const pullRefresh = usePullRefresh([() => devices.refetch(), () => bill.refetch()], {
    onError: () => showSnackbar(t('devices.refreshFailed')),
  });

  const renderBody = () => {
    if (!home.data || !devices.data) {
      const failure = failed.find((query) => query.data === undefined);
      if (failure) return <ErrorState error={failure.error} onRetry={retry} />;
      if (queries.some((query) => query.data === undefined && query.fetchStatus === 'paused')) {
        return <OfflineState />;
      }
      return <LoadingState />;
    }

    const daily =
      home.data?.detail === 'daily' ||
      devices.data.some((device) => !isUnmatchedDevice(device) && device.on === null);
    const sorted = sortDevicesForList(devices.data);
    const filtered = filterDevices(sorted, search);
    const totalKwh = sorted.reduce((sum, device) => sum + device.periodKwh, 0);
    const hasPrice = bill.isSuccess;
    const rate = hasPrice ? pricePerKwh([totalKwh], bill.data?.amountTotal) : null;
    const refreshError = devices.isError ? devices.error : bill.isError ? bill.error : null;

    return (
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-3 px-4 pt-2 pb-4"
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={(event) => reportScroll(event.nativeEvent.contentOffset.y)}
        refreshControl={
          <RefreshControl refreshing={pullRefresh.refreshing} onRefresh={pullRefresh.onRefresh} />
        }
      >
        {refreshError ? <Banner tone="error">{errorMessage(refreshError, t)}</Banner> : null}

        {devices.fetchStatus === 'paused' && devices.dataUpdatedAt > 0 ? (
          <Banner tone="info">
            {t('devices.offlineCached', {
              time: formatVnTime(devices.dataUpdatedAt, locale),
            })}
          </Banner>
        ) : null}

        {daily ? <Banner tone="info">{t('devices.dailyNote')}</Banner> : null}

        {sorted.length === 0 ? (
          <View className="items-center gap-3 py-8">
            <DeviceIcon type="unknown" size="lg" />
            <EmptyState
              className="flex-none p-2"
              title={t('devices.empty.title')}
              description={t('devices.empty.description')}
            />
          </View>
        ) : (
          <>
            <Input>
              <InputField
                value={search}
                onChangeText={setSearch}
                placeholder={t('devices.searchPlaceholder')}
                aria-label={t('devices.searchPlaceholder')}
                accessibilityLabel={t('devices.searchPlaceholder')}
                returnKeyType="search"
              />
            </Input>

            <Text size="xs" className="text-muted-foreground px-2 pt-1 font-bold uppercase">
              {hasPrice ? t('devices.groupLabel') : t('devices.groupLabelKwh')}
            </Text>

            {filtered.length === 0 ? (
              <EmptyState className="flex-none" title={t('devices.searchEmpty')} />
            ) : (
              <ListGroup>
                {filtered.map((device) => {
                  const unmatched = isUnmatchedDevice(device);
                  const active =
                    !daily && !unmatched && device.on === true && device.watts !== null;
                  const subtitle = unmatched
                    ? t('devices.learning')
                    : active && device.watts !== null
                      ? t('devices.runningWatts', {
                          watts: formatNumber(Math.round(device.watts), locale),
                        })
                      : (device.room ?? undefined);
                  const primaryValue =
                    rate !== null
                      ? formatMoneyShort(device.periodKwh * rate, locale)
                      : t('devices.stats.kwh', {
                          kwh: formatNumber(device.periodKwh, locale, { maximumFractionDigits: 1 }),
                        });
                  const sharePct = `${Math.round(deviceShare(device, totalKwh) * 100)}%`;
                  const label = [device.name, subtitle, primaryValue, sharePct]
                    .filter(Boolean)
                    .join(', ');

                  return (
                    <ListRow
                      key={device.id}
                      testID={`device-row-${device.id}`}
                      size="tall"
                      leading={<DeviceIcon type={device.catalogType ?? device.type} />}
                      title={device.name}
                      subtitle={subtitle}
                      subtitleTone={active ? 'primary' : 'default'}
                      value={
                        <View className="shrink-0 items-end gap-0.5">
                          <Text size="md" className="text-foreground font-semibold tabular-nums">
                            {primaryValue}
                          </Text>
                          <Text size="xs" className="text-muted-foreground tabular-nums">
                            {sharePct}
                          </Text>
                        </View>
                      }
                      accessibilityLabel={label}
                      onPress={() =>
                        router.push({ pathname: '/devices/[id]', params: { id: device.id } })
                      }
                    />
                  );
                })}
              </ListGroup>
            )}
          </>
        )}

        <View style={{ height: tabBarInset }} />
      </ScrollView>
    );
  };

  return (
    <View className="bg-background flex-1">
      <AppHeader title={t('tabs.devices')} />
      {renderBody()}
    </View>
  );
}
