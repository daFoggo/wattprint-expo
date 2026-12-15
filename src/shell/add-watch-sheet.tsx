import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ActionsheetScrollView } from '@/components/ui/actionsheet';
import { SheetHeader } from '@/components/shared/sheet-header';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { OfflineState } from '@/components/states/offline-state';
import { BottomSheet } from '@/components/shared/bottom-sheet';
import { useAddWatch, useSetDeviceEvent } from '@/features/alerts/hooks/use-alert-mutations';
import { watchEndDate, type WatchEnd } from '@/features/alerts/presentation';
import { alertSources, billHistory } from '@/features/alerts/sources';
import {
  deviceLevels,
  deviceLevelTemplate,
  templatesFor,
  watchInput,
  type Template,
} from '@/features/alerts/templates';
import { currentBillQuery, pastBillsQuery } from '@/features/billing/queries';
import { isUnmatchedDevice } from '@/features/devices/device-helpers';
import { deviceQuery, devicesQuery } from '@/features/devices/queries';
import type { Device } from '@/features/devices/schemas';
import type { Home } from '@/features/household/schemas';
import { overviewQuery, dailyStatsQuery, powerSeriesQuery } from '@/features/energy/queries';
import { cyclePrice } from '@/lib/pricing';
import { usePushPromptStore } from '@/stores/push-prompt-store';
import { showSnackbar } from '@/stores/snackbar-store';

import { TemplatesSkeleton } from './components/watch-sheet-skeletons';
import { WatchTemplateList } from './components/watch-template-list';
import { WatchConfigure } from './components/watch-configure';
import { WatchChooser } from './components/watch-chooser';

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
  const days = useQuery({ ...dailyStatsQuery(home.id, daily), enabled: forHome });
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
        bills: billHistory(bills.data ?? []),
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
  const templateTitle = template
    ? t(`alerts.add.templates.${template.key}.title`)
    : t('alerts.add.title');
  return (
    <BottomSheet
      open
      onClose={() => {
        if (!save.isPending) onClose();
      }}
    >
      <SheetHeader
        title={chooser ? t(`alerts.add.${chooser}`) : templateTitle}
        onClose={close}
        closeLabel={t(template || chooser ? 'alerts.back' : 'alerts.close')}
        onConfirm={canSave ? persist : undefined}
        confirmLabel={t('alerts.add.save')}
        busy={save.isPending}
      />
      <ActionsheetScrollView
        className="w-full"
        contentContainerClassName="gap-3 px-4 pb-6"
        keyboardShouldPersistTaps="handled"
      >
        {chooser ? (
          <WatchChooser
            chooser={chooser}
            choices={choices}
            selectedDevice={selectedDevice}
            value={value}
            ends={ends}
            locale={locale}
            setDeviceId={setDeviceId}
            setValue={setValue}
            setEnds={setEnds}
            onClose={() => setChooser(null)}
          />
        ) : template ? (
          <WatchConfigure
            template={template}
            run={run}
            level={level}
            event={event}
            deviceDetail={deviceDetail}
            selectedDevice={selectedDevice}
            chooseDevice={initialDevice ? undefined : () => setChooser('device')}
            openedAt={openedAt}
            value={value}
            repeat={repeat}
            ends={ends}
            locale={locale}
            setChooser={setChooser}
            setValue={setValue}
            setRepeat={setRepeat}
            saveErrorValue={save.error}
          />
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
          <WatchTemplateList templates={templates} pickTemplate={pickTemplate} />
        )}
      </ActionsheetScrollView>
    </BottomSheet>
  );
}
