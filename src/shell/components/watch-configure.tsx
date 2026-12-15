import { useTranslation } from 'react-i18next';
import type { UseQueryResult } from '@tanstack/react-query';

import { Banner } from '@/components/shared/banner';
import { BarChart } from '@/components/charts/bar-chart';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';
import { SwitchRow } from '@/components/shared/switch-row';
import { Text } from '@/components/ui/text';
import { NumberStepper } from '@/components/shared/number-stepper';
import { formatFigure, saveError, type WatchEnd } from '@/features/alerts/presentation';
import { activeDeviceDays, previewCount, type Template } from '@/features/alerts/templates';
import type { Device, DeviceDetail } from '@/features/devices/schemas';

import { DevicePreviewSkeleton } from './watch-sheet-skeletons';

type Props = {
  template: Template;
  run: boolean;
  level?: Template['key'];
  event: 'device_on' | 'device_off' | null;
  deviceDetail: UseQueryResult<DeviceDetail>;
  selectedDevice?: Device;
  chooseDevice?: () => void;
  openedAt: number;
  value: number;
  repeat: boolean;
  ends: WatchEnd;
  locale: string;
  setChooser: (chooser: 'minutes' | 'ends') => void;
  setValue: (value: number) => void;
  setRepeat: (repeat: boolean) => void;
  saveErrorValue: unknown;
};

export function WatchConfigure({
  template,
  run,
  level,
  event,
  deviceDetail,
  selectedDevice,
  chooseDevice,
  openedAt,
  value,
  repeat,
  ends,
  locale,
  setChooser,
  setValue,
  setRepeat,
  saveErrorValue,
}: Props) {
  const { t } = useTranslation();
  const history = run
    ? (deviceDetail.data?.days.map((day) => day.longestMin) ?? [])
    : (template?.history ?? []);
  const hits = previewCount(history, value);
  const figure = formatFigure(value, template?.unit ?? '', locale);
  const bars = history.map((item, index) => ({ key: String(index), value: item }));

  const devicePreview = Boolean(run || level || event);
  return (
    <>
      {saveErrorValue != null ? (
        <Banner tone="error">{saveError(saveErrorValue, template.metric, t, locale)}</Banner>
      ) : null}
      {event && deviceDetail.data ? (
        <Text size="sm" className="text-muted-foreground">
          {t('alerts.add.ran', {
            device: selectedDevice?.name,
            count: activeDeviceDays(deviceDetail.data.days, openedAt),
          })}
        </Text>
      ) : null}
      {template.unit ? (
        <>
          {run ? (
            <ListGroup>
              <ListRow
                title={t('alerts.add.minutes')}
                value={figure}
                onPress={() => setChooser('minutes')}
              />
            </ListGroup>
          ) : (
            <NumberStepper
              value={value}
              label={figure}
              step={template.step}
              decreaseLabel={t('alerts.add.decrease')}
              increaseLabel={t('alerts.add.increase')}
              onChange={setValue}
            />
          )}
          {devicePreview && deviceDetail.isError && !deviceDetail.data ? (
            <ErrorState
              className="flex-none"
              error={deviceDetail.error}
              onRetry={() => void deviceDetail.refetch()}
            />
          ) : devicePreview && deviceDetail.fetchStatus === 'paused' && !deviceDetail.data ? (
            <OfflineState />
          ) : devicePreview && deviceDetail.isPending ? (
            <DevicePreviewSkeleton />
          ) : (
            <>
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
            </>
          )}
        </>
      ) : null}
      {event && deviceDetail.isError && !deviceDetail.data ? (
        <Banner tone="info">{t('alerts.add.noPreview')}</Banner>
      ) : null}
      <ListGroup>
        {template.group === 'device' ? (
          <ListRow
            title={t('alerts.add.device')}
            value={selectedDevice?.name}
            onPress={chooseDevice}
          />
        ) : null}
        {template.group !== 'device' ? (
          <SwitchRow title={t('alerts.add.repeat')} value={repeat} onValueChange={setRepeat} />
        ) : null}
        {event ? null : (
          <ListRow
            title={t('alerts.add.ends')}
            value={t(`alerts.add.${ends}`)}
            onPress={() => setChooser('ends')}
          />
        )}
      </ListGroup>
    </>
  );
}
