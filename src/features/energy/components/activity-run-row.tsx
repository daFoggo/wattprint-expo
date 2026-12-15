import { useTranslation } from 'react-i18next';

import { DeviceIcon } from '@/components/shared/device-icon';
import { ActionRow } from '@/components/shared/list-group';
import type { Activity } from '@/features/energy/schemas';
import { formatNumber, formatVnDayLabel } from '@/lib/format';
import { useLocale } from '@/i18n/use-locale';

/** One run: the device, how long and how much, and when; opens the device. */
export function ActivityRunRow({
  run,
  type,
  onPress,
}: {
  run: Activity;
  type: string;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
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
      onPress={onPress}
    />
  );
}
