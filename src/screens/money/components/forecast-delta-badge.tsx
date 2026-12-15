import { useTranslation } from 'react-i18next';

import { Badge, BadgeText } from '@/components/ui/badge';
import { formatSignedPercent } from '@/lib/format';
import { useLocale } from '@/i18n/use-locale';

export function ForecastDeltaBadge({ vsLast }: { vsLast: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <>
      {vsLast !== null ? (
        Math.abs(vsLast) < 0.005 ? (
          <Badge variant="secondary">
            <BadgeText>{t('money.sameAsLast')}</BadgeText>
          </Badge>
        ) : (
          <Badge variant={vsLast > 0 ? 'warning' : 'success'}>
            <BadgeText>
              {t('money.vsLastPct', { pct: formatSignedPercent(vsLast, locale) })}
            </BadgeText>
          </Badge>
        )
      ) : null}
    </>
  );
}
