import { useTranslation } from 'react-i18next';

import { formatCurrency, formatNumber } from '@/lib/format';

export function useWidgetFormat() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const number = (value: number) => formatNumber(value, locale, { maximumFractionDigits: 1 });
  const energy = (value: number) => t('wappi.widget.kwh', { value: number(value) });
  const money = (value: number) => formatCurrency(value, locale, 'VND');

  return { t, i18n, locale, number, energy, money };
}
