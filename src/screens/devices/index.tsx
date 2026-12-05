import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CollapsingScrollView } from '@/components/collapsing-scroll-view';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { Text } from '@/components/ui/text';
import { currentBillQuery } from '@/features/billing/queries';
import { DeviceRow } from '@/features/devices/components/device-row';
import { devicesQuery } from '@/features/devices/queries';
import { homeQuery } from '@/features/household/queries';
import { HeaderActions } from '@/screens/app-header/header-actions';
import { NoHome } from '@/screens/no-home';
import { withMoney } from '@/screens/shared/device-money';

export function Devices() {
  const { t } = useTranslation();
  const home = useQuery(homeQuery());
  const devices = useQuery(devicesQuery());
  const bill = useQuery(currentBillQuery());
  const missing = [home, devices, bill].filter((query) => query.data === undefined);
  const failed = missing.filter((query) => query.isError);

  let content;
  if (home.data === null) {
    content = <NoHome />;
  } else if (failed.length > 0) {
    content = (
      <ErrorState
        error={failed[0].error}
        onRetry={() => {
          for (const query of failed) void query.refetch();
        }}
      />
    );
  } else if (missing.some((query) => query.isPaused)) {
    content = <OfflineState />;
  } else if (!home.data || !devices.data || !bill.data) {
    content = <LoadingState />;
  } else if (devices.data.length === 0) {
    content = <EmptyState title={t('devices.empty')} />;
  } else {
    const daily = home.data.detail === 'daily';
    const ranked = withMoney(devices.data, bill.data);
    const largestShare = Math.max(...ranked.map(({ share }) => share));
    content = (
      <>
        <Text size="sm" className="text-muted-foreground">
          {t(daily ? 'devices.orderDaily' : 'devices.order')}
        </Text>
        <View className="gap-1">
          {ranked.map((device) => (
            <DeviceRow
              key={device.id}
              device={daily ? { ...device, on: null, watts: null } : device}
              cost={device.cost}
              share={device.share}
              largestShare={largestShare}
            />
          ))}
        </View>
      </>
    );
  }

  return (
    <CollapsingScrollView
      title={t('tabs.devices')}
      action={<HeaderActions />}
      contentContainerClassName="grow gap-3 px-4 pb-4"
    >
      {content}
    </CollapsingScrollView>
  );
}
