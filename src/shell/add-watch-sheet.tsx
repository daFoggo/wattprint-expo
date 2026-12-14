import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { BarChart } from '@/components/charts/bar-chart';
import { ListGroup, ListRow, RowChevron } from '@/components/shared/list-group';
import { RadioRow } from '@/components/shared/radio-row';
import { SheetHeader } from '@/components/shared/sheet-header';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { SwitchRow } from '@/components/shared/switch-row';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Text } from '@/components/ui/text';
import { NumberStepper } from '@/components/shared/number-stepper';
import { useAddWatch, useSetDeviceEvent } from '@/features/alerts/hooks/use-alert-mutations';
import { saveError, watchEndDate, type WatchEnd } from '@/features/alerts/presentation';
import { formatFigure } from '@/features/alerts/schemas';
import { alertSources } from '@/features/alerts/sources';
import {
  activeDeviceDays,
  deviceLevels,
  deviceLevelTemplate,
  previewCount,
  RUN_MINUTES,
  templatesFor,
  watchInput,
  type Template,
} from '@/features/alerts/templates';
import { currentBillQuery, pastBillsQuery } from '@/features/billing/queries';
import { isUnmatchedDevice } from '@/features/devices/pricing';
import { deviceQuery, devicesQuery } from '@/features/devices/queries';
import type { Device } from '@/features/devices/schemas';
import type { Home } from '@/features/household/schemas';
import { overviewQuery } from '@/features/energy/queries';
import { dailyStatsQuery, powerSeriesQuery } from '@/features/stats/queries';
import { cyclePrice } from '@/lib/pricing';
import { usePushPromptStore } from '@/stores/push-prompt-store';
import { showSnackbar } from '@/stores/snackbar-store';

const groups = ['money', 'device', 'home'] as const;
const endChoices = ['default', 'cycle', 'week', 'month'] as const;

/** The run chart of a device and the line under it. */
function DevicePreviewSkeleton() {
  return (
    <Skeleton className="gap-3">
      <View className="h-32 flex-row items-end gap-2">
        {['h-20', 'h-28', 'h-16', 'h-24', 'h-32', 'h-20', 'h-24'].map((height, index) => (
          <Bone key={index} className={`flex-1 rounded-lg ${height}`} />
        ))}
      </View>
      <Bone className="h-5 w-56" />
    </Skeleton>
  );
}

/** The template list: a label and its rows for each group. */
function TemplatesSkeleton() {
  const { t } = useTranslation();
  return groups.map((group) => (
    <View className="gap-1" key={group}>
      <Text size="sm" bold className="text-muted-foreground" accessibilityRole="header">
        {t(`alerts.add.groups.${group}`)}
      </Text>
      <ListGroup>
        {[0, 1].map((row) => (
          <View key={row} className="min-h-14 flex-row items-center gap-3 px-4 py-2">
            <Skeleton className="flex-1 flex-row items-center gap-3">
              <View className="flex-1 gap-1">
                <Bone className="h-6 w-36" />
                <Bone className="h-5 w-52" />
              </View>
            </Skeleton>
            <RowChevron />
          </View>
        ))}
      </ListGroup>
    </View>
  ));
}

export function AddWatchSheet({
  home,
  initialDevice,
  onClose,
}: {
  home: Home;
  initialDevice?: Device;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  // A device with no live reading (on === null) is watched by the day, like the web's byDay.
  const daily = home.detail === 'daily' || initialDevice?.on === null;
  const forHome = !initialDevice;
  const [choice, setTemplate] = useState<Template | null>(null);
  const [chooser, setChooser] = useState<'device' | 'ends' | 'minutes' | null>(null);
  const [adjustedValue, setValue] = useState<number | null>(null);
  const [deviceId, setDeviceId] = useState(initialDevice?.id ?? '');
  const [repeat, setRepeat] = useState(true);
  const [ends, setEnds] = useState<WatchEnd>('default');
  const [openedAt] = useState(() => Date.now());
  const addWatch = useAddWatch(home.id);
  const setDeviceEvent = useSetDeviceEvent(home.id);
  const event = choice?.key === 'device_on' || choice?.key === 'device_off' ? choice.key : null;
  const save = event ? setDeviceEvent : addWatch;
  const days = useQuery({ ...dailyStatsQuery(daily), enabled: forHome });
  const bills = useQuery({ ...pastBillsQuery(), enabled: forHome });
  const bill = useQuery(currentBillQuery());
  const power = useQuery({ ...powerSeriesQuery(home.id, 'week'), enabled: forHome && !daily });
  const needsLiveWatts =
    forHome && !daily && power.data !== undefined && power.data.points.length < 2;
  const overview = useQuery({
    ...overviewQuery(home.id),
    enabled: needsLiveWatts,
  });
  const devices = useQuery({ ...devicesQuery(), enabled: forHome && !daily });
  const choices = initialDevice
    ? [initialDevice]
    : daily
      ? []
      : (devices.data ?? []).filter((item) => !isUnmatchedDevice(item));
  const selectedDevice = choices.find((item) => item.id === deviceId) ?? choices[0];
  const level = initialDevice
    ? deviceLevels(daily).find((metric) => metric === choice?.key)
    : undefined;
  const run = choice?.key === 'device_run_min' && !level;
  const deviceDetail = useQuery({
    ...deviceQuery(selectedDevice?.id ?? ''),
    enabled: Boolean((run || level || event) && selectedDevice),
  });
  const reads = forHome ? [days, bills, bill, ...(daily ? [] : [power, devices])] : [];
  const failed = reads.find((query) => query.isError && query.data === undefined);
  const pending = reads.some((query) => query.isPending) || (needsLiveWatts && overview.isPending);
  const paused =
    reads.some((query) => query.fetchStatus === 'paused' && query.data === undefined) ||
    (needsLiveWatts && overview.fetchStatus === 'paused' && overview.data === undefined);
  const price = cyclePrice(bill.data);
  const points = power.data?.points ?? [];
  const sources = forHome
    ? alertSources({
        days: days.data?.days ?? [],
        bills: [...(bills.data ?? [])]
          .sort((a, b) => a.periodStart.localeCompare(b.periodStart))
          .map(({ month, cost }) => ({ month, amount: cost })),
        power: points,
        price,
        locale,
        billNow: bill.data?.amountTotal,
        powerNow: overview.data?.watts,
      }).filter((source) => !daily || source.key !== 'power')
    : [];
  const templates = initialDevice
    ? [
        ...deviceLevels(daily).map((metric) => deviceLevelTemplate(metric, [], price)),
        ...templatesFor([], !daily).filter((item) => item.unit === null),
      ]
    : templatesFor(sources, choices.length > 0);
  const template = level
    ? deviceLevelTemplate(level, deviceDetail.data?.days ?? [], price)
    : choice;
  const value = adjustedValue ?? template?.start ?? 0;
  const canSave =
    template &&
    !chooser &&
    (!daily || !initialDevice || level) &&
    (!level || template.history.length >= 2) &&
    (level !== 'device_kwh_today' || !bill.isPending);

  const pickTemplate = (item: Template) => {
    save.reset();
    setValue(null);
    setTemplate(item);
  };
  const close = () => {
    if (save.isPending) return;
    if (chooser) setChooser(null);
    else if (template) {
      setTemplate(null);
      save.reset();
    } else onClose();
  };
  const persist = () => {
    if (!canSave || !template || save.isPending || (template.group === 'device' && !selectedDevice))
      return;
    const label = t(`alerts.add.templates.${template.key}.label`, { device: selectedDevice?.name });
    const onSuccess = () => {
      onClose();
      showSnackbar(t('alerts.add.saved'));
      usePushPromptStore.getState().request();
    };
    if (event && selectedDevice) {
      setDeviceEvent.mutate(
        { metric: event, deviceId: selectedDevice.id, enabled: true, label },
        { onSuccess },
      );
      return;
    }
    const input = watchInput({
      template,
      value,
      price,
      repeat,
      deviceId: selectedDevice?.id ?? '',
      label,
    });
    const endsOn = watchEndDate(ends, home.profile.billingDay);
    addWatch.mutate(endsOn ? { ...input, ends_on: endsOn } : input, { onSuccess });
  };
  const history = run
    ? (deviceDetail.data?.days.map((day) => day.longestMin) ?? [])
    : (template?.history ?? []);
  const hits = previewCount(history, value);
  const figure = formatFigure(value, template?.unit ?? '', locale);
  const bars = history.map((item, index) => ({ key: String(index), value: item }));
  const templateTitle = template
    ? t(`alerts.add.templates.${template.key}.title`)
    : t('alerts.add.title');
  const devicePreview = Boolean(run || level || event);
  return (
    <Actionsheet
      isOpen
      onClose={() => {
        if (!save.isPending) onClose();
      }}
    >
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <SheetHeader
          title={chooser ? t(`alerts.add.${chooser}`) : templateTitle}
          onClose={close}
          closeLabel={t(template || chooser ? 'alerts.back' : 'alerts.close')}
          onConfirm={canSave ? persist : undefined}
          confirmLabel={t('alerts.add.save')}
          busy={save.isPending}
        />
        <ScrollView
          className="w-full"
          contentContainerClassName="gap-3 px-4 pb-6"
          keyboardShouldPersistTaps="handled"
        >
          {chooser === 'device' ? (
            <ListGroup>
              {choices.map((item) => (
                <RadioRow
                  key={item.id}
                  title={item.name}
                  selected={item.id === selectedDevice?.id}
                  onPress={() => {
                    setDeviceId(item.id);
                    setChooser(null);
                  }}
                />
              ))}
            </ListGroup>
          ) : chooser === 'minutes' ? (
            <ListGroup>
              {RUN_MINUTES.map((minutes) => (
                <RadioRow
                  key={minutes}
                  title={formatFigure(minutes, 'min', locale)}
                  selected={minutes === value}
                  onPress={() => {
                    setValue(minutes);
                    setChooser(null);
                  }}
                />
              ))}
            </ListGroup>
          ) : chooser === 'ends' ? (
            <ListGroup>
              {endChoices.map((item) => (
                <RadioRow
                  key={item}
                  title={t(`alerts.add.${item}`)}
                  selected={item === ends}
                  onPress={() => {
                    setEnds(item);
                    setChooser(null);
                  }}
                />
              ))}
            </ListGroup>
          ) : template ? (
            <>
              {save.isError ? (
                <Banner tone="error">{saveError(save.error, template.metric, t, locale)}</Banner>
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
                      onChange={setValue}
                    />
                  )}
                  {devicePreview && deviceDetail.isError && !deviceDetail.data ? (
                    <ErrorState
                      className="flex-none"
                      error={deviceDetail.error}
                      onRetry={() => void deviceDetail.refetch()}
                    />
                  ) : devicePreview &&
                    deviceDetail.fetchStatus === 'paused' &&
                    !deviceDetail.data ? (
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
                    onPress={initialDevice ? undefined : () => setChooser('device')}
                  />
                ) : null}
                {template.group !== 'device' ? (
                  <SwitchRow
                    title={t('alerts.add.repeat')}
                    value={repeat}
                    onValueChange={setRepeat}
                  />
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
          ) : failed ? (
            <ErrorState
              className="flex-none"
              error={failed.error}
              onRetry={() => {
                for (const read of reads) if (read.isError) void read.refetch();
              }}
            />
          ) : paused ? (
            <OfflineState />
          ) : pending ? (
            <TemplatesSkeleton />
          ) : templates.length === 0 ? (
            <EmptyState className="flex-none" title={t('alerts.emptyWatches')} />
          ) : (
            groups.map((group) => {
              const items = templates.filter((item) => item.group === group);
              return items.length ? (
                <View className="gap-1" key={group}>
                  <Text size="sm" bold className="text-muted-foreground" accessibilityRole="header">
                    {t(`alerts.add.groups.${group}`)}
                  </Text>
                  <ListGroup>
                    {items.map((item) => (
                      <ListRow
                        key={item.key}
                        title={t(`alerts.add.templates.${item.key}.title`)}
                        subtitle={t(`alerts.add.templates.${item.key}.hint`)}
                        onPress={() => pickTemplate(item)}
                      />
                    ))}
                  </ListGroup>
                </View>
              ) : null;
            })
          )}
        </ScrollView>
      </ActionsheetContent>
    </Actionsheet>
  );
}
