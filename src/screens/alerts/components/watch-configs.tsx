import { useTranslation } from 'react-i18next';

import { BarChart } from '@/components/charts/bar-chart';
import { Banner } from '@/components/shared/banner';
import { ActionRow, ListGroup } from '@/components/shared/list-group';
import { NumberStepper } from '@/components/shared/number-stepper';
import { SwitchRow } from '@/components/shared/switch-row';
import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';
import { Text } from '@/components/ui/text';
import { formatFigure, saveError } from '@/features/alerts/presentation';
import { activeDeviceDays, previewCount } from '@/features/alerts/templates';

import { useAddWatchFlow } from './add-watch-provider';
import { DevicePreviewSkeleton } from './watch-sheet-skeletons';

function WatchSaveError() {
  const { t } = useTranslation();
  const { state, meta } = useAddWatchFlow();
  if (state.saveError == null || !state.template) return null;
  return (
    <Banner tone="error">
      {saveError(state.saveError, state.template.metric, t, meta.locale)}
    </Banner>
  );
}

function WatchSettingsGroup({ showEnds }: { showEnds: boolean }) {
  const { t } = useTranslation();
  const { state, actions } = useAddWatchFlow();
  if (!state.template) return null;
  return (
    <ListGroup>
      {state.template.group === 'device' ? (
        <ActionRow
          title={t('alerts.add.device')}
          value={state.selectedDevice?.name}
          onPress={state.canChooseDevice ? () => actions.setChooser('device') : undefined}
        />
      ) : null}
      {state.template.group !== 'device' ? (
        <SwitchRow
          title={t('alerts.add.repeat')}
          value={state.repeat}
          onValueChange={actions.setRepeat}
        />
      ) : null}
      {showEnds ? (
        <ActionRow
          title={t('alerts.add.ends')}
          value={t(`alerts.add.${state.ends}`)}
          onPress={() => actions.setChooser('ends')}
        />
      ) : null}
    </ListGroup>
  );
}

function ThresholdPreviewChart({
  history,
  needsDevicePreview,
}: {
  history: number[];
  needsDevicePreview: boolean;
}) {
  const { t } = useTranslation();
  const { state, meta } = useAddWatchFlow();
  if (!state.template) return null;
  const { devicePreview } = state;
  if (needsDevicePreview && devicePreview.isError) {
    return (
      <ErrorState
        className="flex-none"
        error={devicePreview.error}
        onRetry={devicePreview.refetch}
      />
    );
  }
  if (needsDevicePreview && devicePreview.isPaused) return <OfflineState />;
  if (needsDevicePreview && devicePreview.isPending) return <DevicePreviewSkeleton />;

  const figure = formatFigure(state.value, state.template.unit ?? '', meta.locale);
  const hits = previewCount(history, state.value);
  const bars = history.map((item, index) => ({ key: String(index), value: item }));
  return (
    <>
      <BarChart
        bars={bars}
        target={state.value}
        accessibilityLabel={t('alerts.add.chart', { value: figure })}
      />
      <Text size="sm" className="text-muted-foreground">
        {hits === null
          ? t('alerts.add.noPreview')
          : t('alerts.add.preview', {
              hits,
              period: t(`alerts.add.period.${state.template.key}`),
            })}
      </Text>
    </>
  );
}

export function EventWatchConfig() {
  const { t } = useTranslation();
  const { state, meta } = useAddWatchFlow();
  return (
    <>
      <WatchSaveError />
      {state.devicePreview.days ? (
        <Text size="sm" className="text-muted-foreground">
          {t('alerts.add.ran', {
            device: state.selectedDevice?.name,
            count: activeDeviceDays(state.devicePreview.days, meta.openedAt),
          })}
        </Text>
      ) : null}
      {state.devicePreview.isError ? (
        <Banner tone="info">{t('alerts.add.noPreview')}</Banner>
      ) : null}
      <WatchSettingsGroup showEnds={false} />
    </>
  );
}

export function RunMinutesWatchConfig() {
  const { t } = useTranslation();
  const { state, actions, meta } = useAddWatchFlow();
  if (!state.template) return null;
  const figure = formatFigure(state.value, state.template.unit ?? '', meta.locale);
  const history = state.devicePreview.days?.map((day) => day.longestMin) ?? [];
  return (
    <>
      <WatchSaveError />
      <ListGroup>
        <ActionRow
          title={t('alerts.add.minutes')}
          value={figure}
          onPress={() => actions.setChooser('minutes')}
        />
      </ListGroup>
      <ThresholdPreviewChart history={history} needsDevicePreview />
      <WatchSettingsGroup showEnds />
    </>
  );
}

export function ThresholdWatchConfig() {
  const { t } = useTranslation();
  const { state, actions, meta } = useAddWatchFlow();
  if (!state.template) return null;
  const figure = formatFigure(state.value, state.template.unit ?? '', meta.locale);
  return (
    <>
      <WatchSaveError />
      <NumberStepper
        value={state.value}
        label={figure}
        step={state.template.step}
        decreaseLabel={t('alerts.add.decrease')}
        increaseLabel={t('alerts.add.increase')}
        onChange={actions.setValue}
      />
      <ThresholdPreviewChart
        history={state.template.history}
        needsDevicePreview={Boolean(state.level)}
      />
      <WatchSettingsGroup showEnds />
    </>
  );
}
