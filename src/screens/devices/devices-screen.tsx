import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { TAB_SCREEN } from '@/components/layout/spacing';
import { SectionLabel } from '@/components/shared/section-label';
import { Banner } from '@/components/shared/banner';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';
import { PreviewState } from '@/components/states/preview-state';
import { Input, InputField } from '@/components/ui/input';
import { currentBillQuery } from '@/features/billing/queries';
import {
  filterDevices,
  isUnmatchedDevice,
  sortDevicesForList,
} from '@/features/devices/device-helpers';
import { devicesQuery } from '@/features/devices/queries';
import { homeQuery } from '@/features/household/queries';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { errorMessage } from '@/lib/errors';
import { formatVnTime } from '@/lib/format';
import { pricePerKwh } from '@/lib/pricing';
import { AppHeader } from '@/screens/layout/app-header';
import { showSnackbar } from '@/stores/snackbar-store';
import { DeviceList, DeviceListSkeleton } from '@/screens/devices/components/device-list';

import { SAMPLE_DEVICE_RATE, SAMPLE_DEVICES_TOTAL_KWH, sampleDevices } from './preview-data';

export function DevicesScreen() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const [search, setSearch] = useState('');
  const tabBarInset = useTabBarInset();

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

  const searchField = (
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
  );

  const renderBody = () => {
    if (!home.data || !devices.data) {
      const failure = failed.find((query) => query.data === undefined);
      if (failure) return <ErrorState error={failure.error} onRetry={retry} />;
      if (queries.some((query) => query.data === undefined && query.fetchStatus === 'paused')) {
        return <OfflineState />;
      }
      return (
        <View className={TAB_SCREEN}>
          {searchField}
          <View className="gap-2">
            <SectionLabel>{t('devices.groupLabel')}</SectionLabel>
            <DeviceListSkeleton />
          </View>
        </View>
      );
    }

    const daily =
      home.data?.detail === 'daily' ||
      devices.data.some((device) => !isUnmatchedDevice(device) && device.on === null);
    const sorted = sortDevicesForList(devices.data);
    const filtered = filterDevices(sorted, search);
    // Shares are of the devices' own month; money uses the bill's price.
    const totalKwh = sorted.reduce((sum, device) => sum + device.periodKwh, 0);
    const hasPrice = bill.isSuccess;
    const rate = hasPrice ? pricePerKwh(bill.data) : null;
    const refreshError = devices.isError ? devices.error : bill.isError ? bill.error : null;

    return (
      <ScrollView
        className="flex-1"
        contentContainerClassName={TAB_SCREEN}
        keyboardShouldPersistTaps="handled"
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
          <PreviewState
            title={t('devices.empty.title')}
            description={t('devices.empty.description')}
          >
            <DeviceList
              devices={sampleDevices(t)}
              totalKwh={SAMPLE_DEVICES_TOTAL_KWH}
              granularity={daily ? 'daily' : 'hourly'}
              rate={SAMPLE_DEVICE_RATE}
            />
          </PreviewState>
        ) : (
          <>
            {searchField}

            <View className="gap-2">
              <SectionLabel>
                {hasPrice ? t('devices.groupLabel') : t('devices.groupLabelKwh')}
              </SectionLabel>

              {filtered.length === 0 ? (
                <EmptyState className="flex-none" title={t('devices.searchEmpty')} />
              ) : (
                <DeviceList
                  devices={filtered}
                  totalKwh={totalKwh}
                  granularity={daily ? 'daily' : 'hourly'}
                  rate={rate}
                  onSelect={(device) =>
                    router.push({ pathname: '/devices/[id]', params: { id: device.id } })
                  }
                />
              )}
            </View>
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
