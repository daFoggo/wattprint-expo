import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ActionRow, ListGroup } from '@/components/shared/list-group';
import { SwitchRow } from '@/components/shared/switch-row';
import { BottomSheet, BottomSheetHeader } from '@/components/shared/bottom-sheet';
import {
  usePendingDeviceEvents,
  useSetDeviceEvent,
} from '@/features/alerts/hooks/use-alert-mutations';
import { cancelError, saveError } from '@/features/alerts/presentation';
import type { Watch } from '@/features/alerts/schemas';
import type { Device } from '@/features/devices/schemas';
import type { Home } from '@/features/household/schemas';
import { useLocale } from '@/i18n/use-locale';
import { showSnackbar } from '@/stores/snackbar-store';

const events = ['device_on', 'device_off'] as const;

export function DeviceAlertOptions({
  home,
  device,
  watches,
  onClose,
  onAdd,
}: {
  home: Home;
  device: Device;
  watches: Watch[] | undefined;
  onClose: () => void;
  onAdd: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const toggle = useSetDeviceEvent(home.id);
  const pending = usePendingDeviceEvents(home.id);
  const isOn = (metric: (typeof events)[number]) =>
    pending.findLast((tap) => tap.metric === metric && tap.deviceId === device.id)?.enabled ??
    Boolean(
      watches?.some(
        (watch) =>
          watch.metric === metric && watch.deviceId === device.id && watch.status === 'active',
      ),
    );
  return (
    <BottomSheet open onClose={onClose}>
      <BottomSheetHeader
        title={t('alerts.device.title')}
        onClose={onClose}
        closeLabel={t('alerts.close')}
      />
      <View className="w-full px-4 pb-6">
        <ListGroup>
          {home.detail !== 'daily'
            ? events.map((metric) => (
                <SwitchRow
                  key={metric}
                  title={t(metric === 'device_on' ? 'alerts.device.on' : 'alerts.device.off')}
                  value={isOn(metric)}
                  disabled={!watches}
                  onValueChange={(enabled) => {
                    void toggle
                      .mutateAsync({
                        metric,
                        deviceId: device.id,
                        enabled,
                        label: t(`alerts.add.templates.${metric}.label`, { device: device.name }),
                      })
                      .catch((error) =>
                        showSnackbar(
                          enabled ? saveError(error, metric, t, locale) : cancelError(error, t),
                        ),
                      );
                  }}
                />
              ))
            : null}
          <ActionRow title={t('alerts.add.title')} onPress={onAdd} />
        </ListGroup>
      </View>
    </BottomSheet>
  );
}
