import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { createContext, use, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import {
  useAddWatch as useAddWatchMutation,
  useSetDeviceEvent,
} from '@/features/alerts/hooks/use-alert-mutations';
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
import type { Device, DeviceDetail } from '@/features/devices/schemas';
import { dailyStatsQuery, overviewQuery, powerSeriesQuery } from '@/features/energy/queries';
import { homeQuery } from '@/features/household/queries';
import type { Home } from '@/features/household/schemas';
import { cyclePrice } from '@/lib/domain/pricing';
import { usePushPromptStore } from '@/stores/push-prompt-store';
import { showSnackbar } from '@/stores/snackbar-store';
import { useLocale } from '@/i18n/use-locale';

export type WatchChooserKind = 'device' | 'ends' | 'minutes';

export type DevicePreviewState = {
  days: DeviceDetail['days'] | undefined;
  isError: boolean;
  error: unknown;
  isPaused: boolean;
  isPending: boolean;
  refetch: () => void;
};

export type AddWatchContextValue = {
  state: {
    chooser: WatchChooserKind | null;
    template: Template | null;
    templates: Template[];
    choices: readonly Device[];
    selectedDevice: Device | undefined;
    canChooseDevice: boolean;
    run: boolean;
    level: Template['key'] | undefined;
    event: 'device_on' | 'device_off' | null;
    value: number;
    repeat: boolean;
    ends: WatchEnd;
    canSave: boolean;
    saving: boolean;
    saveError: unknown;
    listStatus: 'ready' | 'pending' | 'paused' | 'error';
    listError: unknown;
    devicePreview: DevicePreviewState;
  };
  actions: {
    pickTemplate: (item: Template) => void;
    setChooser: (chooser: WatchChooserKind | null) => void;
    setDeviceId: (id: string) => void;
    setValue: (value: number | null) => void;
    setRepeat: (repeat: boolean) => void;
    setEnds: (ends: WatchEnd) => void;
    back: () => void;
    persist: () => void;
    retryList: () => void;
  };
  meta: {
    home: Home | undefined;
    locale: string;
    openedAt: number;
  };
};

const AddWatchContext = createContext<AddWatchContextValue | null>(null);

export function useAddWatch(): AddWatchContextValue {
  const ctx = use(AddWatchContext);
  if (!ctx) throw new Error('useAddWatch must be used inside <AddWatchProvider>');
  return ctx;
}

export function AddWatchProvider({
  deviceId: initialDeviceId,
  children,
}: {
  deviceId?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const homeResult = useQuery(homeQuery());
  const home = homeResult.data ?? undefined;
  const homeId = home?.id ?? '';

  const devicesList = useQuery({ ...devicesQuery(), enabled: Boolean(home) });
  const initialDetail = useQuery({
    ...deviceQuery(initialDeviceId ?? ''),
    enabled: Boolean(home && initialDeviceId),
  });
  const initialDevice: Device | undefined = initialDeviceId
    ? (devicesList.data?.find((d) => d.id === initialDeviceId) ?? initialDetail.data)
    : undefined;

  const daily = home?.detail === 'daily' || initialDevice?.on === null;
  const forHome = !initialDeviceId;
  const [choice, setTemplate] = useState<Template | null>(null);
  const [chooser, setChooser] = useState<WatchChooserKind | null>(null);
  const [adjustedValue, setValue] = useState<number | null>(null);
  const [deviceId, setDeviceId] = useState(initialDeviceId ?? '');
  const [repeat, setRepeat] = useState(true);
  const [ends, setEnds] = useState<WatchEnd>('default');
  const [openedAt] = useState(() => Date.now());

  const addWatch = useAddWatchMutation(homeId);
  const setDeviceEvent = useSetDeviceEvent(homeId);
  const event = choice?.key === 'device_on' || choice?.key === 'device_off' ? choice.key : null;
  const save = event ? setDeviceEvent : addWatch;

  const days = useQuery({ ...dailyStatsQuery(homeId, daily), enabled: Boolean(home) && forHome });
  const bills = useQuery({ ...pastBillsQuery(), enabled: Boolean(home) && forHome });
  const bill = useQuery({ ...currentBillQuery(), enabled: Boolean(home) });
  const power = useQuery({
    ...powerSeriesQuery(homeId, 'week'),
    enabled: Boolean(home) && forHome && !daily,
  });
  const needsLiveWatts =
    Boolean(home) && forHome && !daily && power.data !== undefined && power.data.points.length < 2;
  const overview = useQuery({ ...overviewQuery(homeId), enabled: needsLiveWatts });

  const choices = initialDevice
    ? [initialDevice]
    : daily
      ? []
      : (devicesList.data ?? []).filter((item) => !isUnmatchedDevice(item));
  const selectedDevice = choices.find((item) => item.id === deviceId) ?? choices[0];
  const level = initialDeviceId
    ? deviceLevels(daily).find((metric) => metric === choice?.key)
    : undefined;
  const run = choice?.key === 'device_run_min' && !level;
  const deviceDetail = useQuery({
    ...deviceQuery(selectedDevice?.id ?? ''),
    enabled: Boolean((run || level || event) && selectedDevice),
  });

  const reads = forHome
    ? [homeResult, days, bills, bill, ...(daily ? [] : [power, devicesList])]
    : [homeResult, ...(initialDevice ? [] : [devicesList, initialDetail])];
  const failed = reads.find((q) => q.isError && q.data === undefined);
  const paused =
    reads.some((q) => q.fetchStatus === 'paused' && q.data === undefined) ||
    (needsLiveWatts && overview.fetchStatus === 'paused' && overview.data === undefined);
  const pending =
    !home ||
    (Boolean(initialDeviceId) && !initialDevice) ||
    reads.some((q) => q.isPending) ||
    (needsLiveWatts && overview.isPending);

  const listStatus = failed ? 'error' : paused ? 'paused' : pending ? 'pending' : 'ready';
  const price = cyclePrice(bill.data);
  const sources =
    forHome && home
      ? alertSources({
          days: days.data?.days ?? [],
          bills: billHistory(bills.data ?? []),
          power: power.data?.points ?? [],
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
    : forHome
      ? templatesFor(sources, choices.length > 0)
      : [];
  const template = level
    ? deviceLevelTemplate(level, deviceDetail.data?.days ?? [], price)
    : choice;
  const value = adjustedValue ?? template?.start ?? 0;
  const canSave = Boolean(
    home &&
    template &&
    !chooser &&
    (!daily || !initialDeviceId || level) &&
    (!level || template.history.length >= 2) &&
    (level !== 'device_kwh_today' || !bill.isPending),
  );

  const pickTemplate = (item: Template) => {
    save.reset();
    setValue(null);
    setTemplate(item);
  };

  const back = () => {
    if (save.isPending) return;
    if (chooser) setChooser(null);
    else if (template) {
      setTemplate(null);
      save.reset();
    } else {
      router.back();
    }
  };

  const persist = () => {
    if (
      !home ||
      !canSave ||
      !template ||
      save.isPending ||
      (template.group === 'device' && !selectedDevice)
    )
      return;
    const label = t(`alerts.add.templates.${template.key}.label`, { device: selectedDevice?.name });
    const onSuccess = () => {
      router.back();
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

  const retryList = () => {
    for (const read of reads) if (read.isError) void read.refetch();
  };

  const ctx: AddWatchContextValue = {
    state: {
      chooser,
      template,
      templates,
      choices,
      selectedDevice,
      canChooseDevice: !initialDeviceId,
      run,
      level,
      event,
      value,
      repeat,
      ends,
      canSave,
      saving: save.isPending,
      saveError: save.error,
      listStatus,
      listError: failed?.error,
      devicePreview: {
        days: deviceDetail.data?.days,
        isError: deviceDetail.isError && !deviceDetail.data,
        error: deviceDetail.error,
        isPaused: deviceDetail.fetchStatus === 'paused' && !deviceDetail.data,
        isPending: deviceDetail.isPending,
        refetch: () => void deviceDetail.refetch(),
      },
    },
    actions: {
      pickTemplate,
      setChooser,
      setDeviceId,
      setValue,
      setRepeat,
      setEnds,
      back,
      persist,
      retryList,
    },
    meta: { home, locale, openedAt },
  };

  return <AddWatchContext value={ctx}>{children}</AddWatchContext>;
}
