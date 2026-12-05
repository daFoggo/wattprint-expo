import { formatMoneyShort } from '@/lib/format';

// A short amount without the currency mark, for rows whose card already shows it.
export const formatAmount = (value: number, locale: string) =>
  formatMoneyShort(value, locale).replace(/ [đ₫]$/, '');
