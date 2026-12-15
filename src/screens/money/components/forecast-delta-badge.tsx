import { useTranslation } from 'react-i18next';

import { Badge, BadgeText } from '@/components/ui/badge';
import { formatSignedPercent } from '@/lib/format';

export function ForecastDeltaBadge({ vsLast }: { vsLast: number | null }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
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
