import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { DeviceIcon } from '@/components/shared/device-icon';
import { ActionRow } from '@/components/shared/list-group';
import type { Activity } from '@/features/energy/schemas';
import { formatNumber, formatVnDayLabel } from '@/lib/format';

/** One run: the device, how long and how much, and when; opens the device. */
export function ActivityRunRow({ run, type }: { run: Activity; type: string }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  return (
    <ActionRow
      leading={<DeviceIcon type={type} />}
      title={run.name}
      subtitle={
        run.end === null
          ? t('now.activeRun')
          : t('now.minuteRun', {
              minutes: Math.max(1, Math.round((run.end - run.start) / 60_000)),
              kwh: t('plan.kwh', {
                kwh: formatNumber(run.kwh, locale, { maximumFractionDigits: 2 }),
              }),
            })
      }
      value={formatVnDayLabel(run.at, locale, { hour: 'numeric', minute: '2-digit' })}
      onPress={() => router.push({ pathname: '/devices/[id]', params: { id: run.device } })}
    />
  );
}
