import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DeviceIcon } from '@/components/shared/device-icon';
import { ActionRow, ListGroup } from '@/components/shared/list-group';
import { ActionsheetScrollView } from '@/components/ui/actionsheet';
import { BottomSheet, BottomSheetHeader } from '@/components/shared/bottom-sheet';
import { Text } from '@/components/ui/text';
import { formatMoneyShort, formatNumber } from '@/lib/format';
import type { RoomCategory } from '@/features/energy/rooms';
import { useLocale } from '@/i18n/use-locale';

import { ForecastPending } from './rooms-skeleton';
export function RoomDevicesSheet({
  selectedRoom,
  forecastPending,
  onClose,
  openDevice,
}: {
  selectedRoom?: RoomCategory;
  forecastPending: boolean;
  onClose: () => void;
  openDevice: (id: string) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const selectedTotal = selectedRoom?.value ?? 0;
  return (
    <BottomSheet open={selectedRoom !== undefined} onClose={onClose}>
      {selectedRoom ? (
        <>
          <BottomSheetHeader
            title={selectedRoom.label}
            closeLabel={t('stats.close')}
            onClose={onClose}
          />
          <ActionsheetScrollView className="w-full">
            <View className="w-full px-4 pb-6">
              <ListGroup>
                {(selectedRoom.children ?? []).map((device) => (
                  <ActionRow
                    key={device.id}
                    testID={`room-device-${device.id}`}
                    size="tall"
                    leading={<DeviceIcon type={device.deviceType ?? 'unknown'} />}
                    title={device.label}
                    subtitle={
                      forecastPending ? (
                        <ForecastPending />
                      ) : device.forecastRemaining !== null ? (
                        t('money.roomForecastRemaining', {
                          money: formatMoneyShort(device.forecastRemaining, locale),
                        })
                      ) : undefined
                    }
                    value={
                      <View className="items-end">
                        <Text size="md" bold className="text-foreground tabular-nums">
                          {`~${formatMoneyShort(device.value, locale)}`}
                        </Text>
                        <Text size="xs" className="text-muted-foreground tabular-nums">
                          {formatNumber(
                            selectedTotal > 0 ? device.value / selectedTotal : 0,
                            locale,
                            { style: 'percent', maximumFractionDigits: 0 },
                          )}
                        </Text>
                      </View>
                    }
                    onPress={() => openDevice(device.id)}
                  />
                ))}
              </ListGroup>
            </View>
          </ActionsheetScrollView>
        </>
      ) : null}
    </BottomSheet>
  );
}
