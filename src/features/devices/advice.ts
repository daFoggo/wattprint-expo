import type { TFunction } from 'i18next';

import { formatNumber } from '@/lib/format';

import type { DeviceForecastAdvice } from './schemas';

export function adviceLabel(item: DeviceForecastAdvice, locale: string, t: TFunction): string {
  const num = (key: string) =>
    formatNumber(item.params[key] ?? 0, locale, { maximumFractionDigits: 1 });
  switch (item.key) {
    case 'fewer_runs':
      return t('devices.advice.fewer_runs', {
        runs: num('runs_per_week'),
        kwh: num('kwh_per_run'),
      });
    case 'heater_setpoint':
      return t('devices.advice.heater_setpoint', {
        degrees: num('degrees'),
        setpoint: num('setpoint'),
      });
    case 'heater_earlier_off':
      return t('devices.advice.heater_earlier_off', { hours: num('hours') });
    case 'kettle_fill':
      return t('devices.advice.kettle_fill', { share: num('share') });
    case 'fridge_check':
      return t('devices.advice.fridge_check');
  }
}
