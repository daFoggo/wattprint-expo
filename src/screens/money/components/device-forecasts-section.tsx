import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { QueryView } from '@/components/states/query-state';
import { SectionLabel } from '@/components/shared/section-label';
import { DeviceIcon } from '@/components/shared/device-icon';
import { ActionRow, ListGroup } from '@/components/shared/list-group';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { sortDeviceForecasts } from '@/features/billing/forecast';
import type { DeviceForecast } from '@/features/billing/device-forecast-schemas';
import { formatMoneyShort, formatNumber } from '@/lib/format';
import { useLocale } from '@/i18n/use-locale';

/** The per-device forecasts on their way, under their label. */
export function DeviceForecastsSkeleton() {
  const { t } = useTranslation();
  return (
    <View className="gap-2">
      <SectionLabel>{t('money.byDevice')}</SectionLabel>
      <Skeleton>
        <ListGroup>
          {[0, 1, 2].map((i) => (
            <View key={i} className="min-h-16 flex-row items-center gap-3 px-4 py-2">
              <Bone className="size-12 rounded-2xl" />
              <View className="flex-1 gap-1">
                <Bone className="h-6 w-28" />
                <Bone className="h-5 w-40" />
              </View>
              <Bone className="h-6 w-16" />
            </View>
          ))}
        </ListGroup>
      </Skeleton>
    </View>
  );
}

export function DeviceForecastsSection({
  query: deviceForecasts,
  devices,
  onSelect,
}: {
  query: QueryView<unknown> & { isPending: boolean };
  devices: DeviceForecast[] | undefined;
  onSelect: (device: DeviceForecast) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const sortedDevices = devices ? sortDeviceForecasts(devices) : [];
  return deviceForecasts.isPending && deviceForecasts.data === undefined ? (
    <DeviceForecastsSkeleton />
  ) : deviceForecasts.isError && deviceForecasts.data === undefined ? (
    <ErrorState
      className="flex-none p-2"
      error={deviceForecasts.error}
      onRetry={() => void deviceForecasts.refetch()}
    />
  ) : sortedDevices.length > 0 ? (
    <View className="gap-2">
      <SectionLabel>{t('money.byDevice')}</SectionLabel>
      <ListGroup>
        {sortedDevices.map((device) => {
          const subtitle =
            device.kwhP10 !== null && device.kwhP90 !== null
              ? t('money.deviceRange', {
                  low: formatNumber(device.kwhP10, locale, { maximumFractionDigits: 1 }),
                  high: formatNumber(device.kwhP90, locale, { maximumFractionDigits: 1 }),
                })
              : t('money.kwhValue', {
                  kwh: formatNumber(device.kwh, locale, { maximumFractionDigits: 1 }),
                });
          return (
            <ActionRow
              key={device.deviceId}
              size="tall"
              leading={<DeviceIcon type={device.type} />}
              title={device.name}
              subtitle={subtitle}
              value={`~${formatMoneyShort(device.amount, locale)}`}
              onPress={() => onSelect(device)}
            />
          );
        })}
      </ListGroup>
    </View>
  ) : null;
}
