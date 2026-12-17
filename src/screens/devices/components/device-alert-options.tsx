import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BarChart } from '@/components/charts/bar-chart';
import { Banner } from '@/components/shared/banner';
import {
  BottomSheet,
  BottomSheetConfirmAction,
  BottomSheetHeader,
  BottomSheetScrollBody,
} from '@/components/shared/bottom-sheet';
import { ActionRow, ListGroup } from '@/components/shared/list-group';
import { NumberStepper } from '@/components/shared/number-stepper';
import { RadioRow } from '@/components/shared/radio-row';
import { SwitchRow } from '@/components/shared/switch-row';
import { Text } from '@/components/ui/text';
import {
  useAddWatch,
  usePendingDeviceEvents,
  useSetDeviceEvent,
} from '@/features/alerts/hooks/use-alert-mutations';
import {
  cancelError,
  formatFigure,
  saveError,
  watchEndDate,
  type WatchEnd,
} from '@/features/alerts/presentation';
import type { Watch } from '@/features/alerts/schemas';
import {
  deviceLevels,
  deviceLevelTemplate,
  previewCount,
  watchInput,
  type DeviceLevel,
  type Template,
} from '@/features/alerts/templates';
import type { DeviceDetail } from '@/features/devices/schemas';
import type { Home } from '@/features/household/schemas';
import { useLocale } from '@/i18n/use-locale';
import { usePushPromptStore } from '@/stores/push-prompt-store';
import { showSnackbar } from '@/stores/snackbar-store';

const EVENTS = ['device_on', 'device_off'] as const;
const END_CHOICES: readonly WatchEnd[] = ['default', 'cycle', 'week', 'month'];

export function DeviceAlertOptions({
  home,
  device,
  watches,
  price,
  billPending = false,
  onClose,
}: {
  home: Home;
  device: DeviceDetail;
  watches: Watch[] | undefined;
  price: number | null;
  billPending?: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const daily = home.detail === 'daily' || device.on === null;
  const levels = deviceLevels(daily);

  const [level, setLevel] = useState<DeviceLevel | null>(null);
  const [pickingEnds, setPickingEnds] = useState(false);
  const [adjusted, setAdjusted] = useState<{ unit: Template['unit']; value: number } | null>(null);
  const [ends, setEnds] = useState<WatchEnd>('default');

  const addWatch = useAddWatch(home.id);
  const toggle = useSetDeviceEvent(home.id);
  const pending = usePendingDeviceEvents(home.id);

  const activeLevel = daily ? 'device_kwh_today' : level;
  const template = activeLevel ? deviceLevelTemplate(activeLevel, device.days, price) : null;
  const value =
    adjusted && template && adjusted.unit === template.unit
      ? adjusted.value
      : (template?.start ?? 0);
  const canSave = Boolean(
    template &&
    !pickingEnds &&
    template.history.length >= 2 &&
    (activeLevel !== 'device_kwh_today' || !billPending),
  );
  const canStepBack = pickingEnds || (!daily && level !== null);

  const isOn = (metric: (typeof EVENTS)[number]) =>
    pending.findLast((tap) => tap.metric === metric && tap.deviceId === device.id)?.enabled ??
    Boolean(
      watches?.some(
        (watch) =>
          watch.metric === metric && watch.deviceId === device.id && watch.status === 'active',
      ),
    );

  const dismiss = () => {
    if (addWatch.isPending) return;
    onClose();
  };

  const stepBack = () => {
    if (addWatch.isPending) return;
    if (pickingEnds) {
      setPickingEnds(false);
      return;
    }
    if (!daily && level !== null) {
      setLevel(null);
      setAdjusted(null);
      setEnds('default');
      addWatch.reset();
      return;
    }
    onClose();
  };

  const pickLevel = (next: DeviceLevel) => {
    addWatch.reset();
    setAdjusted(null);
    setEnds('default');
    setLevel(next);
  };

  const persist = () => {
    if (!template || !canSave || addWatch.isPending) return;
    const label = t(`alerts.add.templates.${template.key}.label`, { device: device.name });
    const input = watchInput({ template, value, price, repeat: true, deviceId: device.id, label });
    const endsOn = watchEndDate(ends, home.profile.billingDay);
    addWatch.mutate(endsOn ? { ...input, ends_on: endsOn } : input, {
      onSuccess: () => {
        onClose();
        showSnackbar(t('alerts.add.saved'));
        usePushPromptStore.getState().request();
      },
    });
  };

  const title = pickingEnds
    ? t('alerts.add.ends')
    : template
      ? t(`alerts.add.templates.${template.key}.title`)
      : t('alerts.device.title');

  const figure = template ? formatFigure(value, template.unit ?? '', locale) : '';
  const hits = template ? previewCount(template.history, value) : null;
  const bars = template
    ? template.history.map((item, index) => ({ key: String(index), value: item }))
    : [];

  return (
    <BottomSheet open onClose={dismiss}>
      <BottomSheetHeader
        title={title}
        leadingIcon={canStepBack ? 'back' : 'close'}
        closeLabel={t(canStepBack ? 'alerts.back' : 'alerts.close')}
        onClose={stepBack}
        trailing={
          template && !pickingEnds && (addWatch.isPending || canSave) ? (
            <BottomSheetConfirmAction
              busy={addWatch.isPending}
              label={t('alerts.add.save')}
              onPress={persist}
            />
          ) : undefined
        }
      />
      <BottomSheetScrollBody contentClassName="gap-4 px-4 pb-6">
        {pickingEnds ? (
          <ListGroup>
            {END_CHOICES.map((choice) => (
              <RadioRow
                key={choice}
                title={t(`alerts.add.${choice}`)}
                selected={choice === ends}
                onPress={() => {
                  setEnds(choice);
                  setPickingEnds(false);
                }}
              />
            ))}
          </ListGroup>
        ) : template ? (
          <>
            {addWatch.error != null ? (
              <Banner tone="error">{saveError(addWatch.error, template.metric, t, locale)}</Banner>
            ) : null}
            <NumberStepper
              value={value}
              label={figure}
              step={template.step}
              decreaseLabel={t('alerts.add.decrease')}
              increaseLabel={t('alerts.add.increase')}
              onChange={(next) => setAdjusted({ unit: template.unit, value: next })}
            />
            <BarChart
              bars={bars}
              target={value}
              accessibilityLabel={t('alerts.add.chart', { value: figure })}
            />
            <Text size="sm" className="text-muted-foreground">
              {hits === null
                ? t('alerts.add.noPreview')
                : t('alerts.add.preview', {
                    hits,
                    period: t(`alerts.add.period.${template.key}`),
                  })}
            </Text>
            <ListGroup>
              <ActionRow
                title={t('alerts.add.ends')}
                value={t(`alerts.add.${ends}`)}
                onPress={() => setPickingEnds(true)}
              />
            </ListGroup>
          </>
        ) : (
          <>
            <ListGroup>
              {EVENTS.map((metric) => (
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
              ))}
            </ListGroup>
            <View className="gap-1">
              <Text size="sm" bold className="text-muted-foreground" accessibilityRole="header">
                {t('alerts.add.title')}
              </Text>
              <ListGroup>
                {levels.map((item) => (
                  <ActionRow
                    key={item}
                    title={t(`alerts.add.templates.${item}.title`)}
                    subtitle={t(`alerts.add.templates.${item}.hint`)}
                    onPress={() => pickLevel(item)}
                  />
                ))}
              </ListGroup>
            </View>
          </>
        )}
      </BottomSheetScrollBody>
    </BottomSheet>
  );
}
