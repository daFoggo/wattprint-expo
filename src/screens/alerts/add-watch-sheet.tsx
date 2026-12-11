import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Banner } from '@/components/banner';
import { BarChart } from '@/components/bar-chart';
import { ListGroup, ListRow } from '@/components/list-group';
import { RadioRow } from '@/components/radio-row';
import { SegmentedControl } from '@/components/segmented-control';
import { SheetHeader } from '@/components/sheet-header';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { LoadingState } from '@/components/states/loading-state';
import { OfflineState } from '@/components/states/offline-state';
import { SwitchRow } from '@/components/switch-row';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Text } from '@/components/ui/text';
import { NumberStepper } from '@/features/alerts/components/number-stepper';
import { useAddWatch, useSetDeviceEvent } from '@/features/alerts/hooks/use-alert-mutations';
import { saveError, watchEndDate, type WatchEnd } from '@/features/alerts/presentation';
import { formatFigure, type WatchOp } from '@/features/alerts/schemas';
import { alertSources, avgPrice } from '@/features/alerts/sources';
import { previewCount, templatesFor, watchInput, type Template } from '@/features/alerts/templates';
import { currentBillQuery, pastBillsQuery } from '@/features/billing/queries';
import { isUnmatchedDevice } from '@/features/devices/pricing';
import { deviceQuery, devicesQuery } from '@/features/devices/queries';
import type { Device } from '@/features/devices/schemas';
import type { Home } from '@/features/household/schemas';
import { dailyStatsQuery, powerSeriesQuery } from '@/features/stats/queries';
import { usePushPromptStore } from '@/stores/push-prompt-store';
import { showSnackbar } from '@/stores/snackbar-store';

const groups = ['money', 'device', 'home'] as const;
const endChoices = ['cycle', 'week', 'month'] as const;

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
  const daily = home.detail === 'daily';
  const forHome = !initialDevice;
  const [template, setTemplate] = useState<Template | null>(null);
  const [chooser, setChooser] = useState<'device' | 'ends' | null>(null);
  const [value, setValue] = useState(0);
  const [deviceId, setDeviceId] = useState(initialDevice?.id ?? '');
  const [op, setOp] = useState<WatchOp>('gt');
  const [repeat, setRepeat] = useState(true);
  const [ends, setEnds] = useState<WatchEnd>('cycle');
  const addWatch = useAddWatch(home.id);
  const setDeviceEvent = useSetDeviceEvent(home.id);
  const event =
    template?.key === 'device_on' || template?.key === 'device_off' ? template.key : null;
  const save = event ? setDeviceEvent : addWatch;
  const days = useQuery({ ...dailyStatsQuery(daily), enabled: forHome });
  const bills = useQuery({ ...pastBillsQuery(), enabled: forHome });
  const bill = useQuery({ ...currentBillQuery(), enabled: forHome });
  const power = useQuery({ ...powerSeriesQuery('week'), enabled: forHome && !daily });
  const devices = useQuery({ ...devicesQuery(), enabled: forHome && !daily });
  const choices = daily
    ? []
    : initialDevice
      ? [initialDevice]
      : (devices.data ?? []).filter((item) => !isUnmatchedDevice(item));
  const selectedDevice = choices.find((item) => item.id === deviceId) ?? choices[0];
  const run = template?.key === 'device_run_min';
  const runDetail = useQuery({
    ...deviceQuery(selectedDevice?.id ?? ''),
    enabled: run && Boolean(selectedDevice),
  });
  const reads = forHome ? [days, bills, bill, ...(daily ? [] : [power, devices])] : [];
  const failed = reads.find((query) => query.isError && query.data === undefined);
  const pending = reads.some((query) => query.isPending);
  const paused = reads.some((query) => query.fetchStatus === 'paused' && query.data === undefined);
  const price = avgPrice(
    bill.data ? { kwh: bill.data.kwh, amount_total: bill.data.amountTotal } : null,
  );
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
        powerNow: points.at(-1)?.watts,
      }).filter((source) => !daily || source.key !== 'power')
    : [];
  const templates = templatesFor(sources, choices.length > 0);

  const pickTemplate = (item: Template) => {
    save.reset();
    setValue(item.start);
    setOp('gt');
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
    if (!template || save.isPending || (template.group === 'device' && !selectedDevice)) return;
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
      op,
      deviceId: selectedDevice?.id ?? '',
      label,
    });
    addWatch.mutate(
      { ...input, ends_on: watchEndDate(ends, home.profile.billingDay) },
      { onSuccess },
    );
  };
  const history = run
    ? (runDetail.data?.days.map((day) => day.longestMin) ?? [])
    : (template?.history ?? []);
  const hits = previewCount(history, value, op);
  const figure = formatFigure(value, template?.unit ?? '', locale);
  const bars = history.map((item, index) => ({ key: String(index), value: item }));
  const templateTitle = template
    ? t(`alerts.add.templates.${template.key}.title`)
    : t('alerts.add.title');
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
          onConfirm={template && !chooser ? persist : undefined}
          confirmLabel={t('alerts.add.save')}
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
              {save.isPending ? <LoadingState className="flex-none p-2" /> : null}
              {template.group !== 'device' ? (
                <SegmentedControl
                  value={op}
                  onChange={setOp}
                  options={[
                    { value: 'gt', label: t('alerts.add.above') },
                    { value: 'lt', label: t('alerts.add.below') },
                  ]}
                />
              ) : null}
              {template.unit ? (
                <>
                  <NumberStepper
                    value={value}
                    label={figure}
                    step={template.step}
                    onChange={setValue}
                  />
                  {run && runDetail.isError ? (
                    <ErrorState
                      className="flex-none"
                      error={runDetail.error}
                      onRetry={() => void runDetail.refetch()}
                    />
                  ) : run && runDetail.fetchStatus === 'paused' && !runDetail.data ? (
                    <OfflineState />
                  ) : run && runDetail.isPending ? (
                    <LoadingState className="flex-none p-2" />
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
            <LoadingState className="flex-none p-2" />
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
