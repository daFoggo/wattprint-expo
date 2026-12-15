import { useTranslation } from 'react-i18next';

import { formatCurrency, formatNumber } from '@/lib/format';
import { useLocale } from '@/i18n/use-locale';

export function useWidgetFormat() {
  const { t, i18n } = useTranslation();
  const locale = useLocale();
  const number = (value: number) => formatNumber(value, locale, { maximumFractionDigits: 1 });
  const energy = (value: number) => t('wappi.widget.kwh', { value: number(value) });
  const money = (value: number) => formatCurrency(value, locale, 'VND');

  return { t, i18n, locale, number, energy, money };
}
