import { Trans, useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Headline, HeadlineEm } from '@/components/shared/headline';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Badge, BadgeText } from '@/components/ui/badge';
import type { BillForecast } from '@/features/billing/schemas';
import { formatMoneyShort } from '@/lib/format';
import { useLocale } from '@/i18n/use-locale';

import { ForecastDeltaBadge } from './forecast-delta-badge';

export function ForecastOverview({
  forecast,
  vsLast,
}: {
  forecast: BillForecast;
  vsLast: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();

  return (
    <View className="gap-2">
      <Headline>
        <Trans
          t={t}
          i18nKey="money.forecastHeadlineNext"
          values={{ money: formatMoneyShort(forecast.amount, locale), tier: forecast.tier }}
          components={{ em: <HeadlineEm /> }}
        />
      </Headline>
      <View className="flex-row flex-wrap items-center gap-2">
        <ForecastDeltaBadge vsLast={vsLast} />
        {forecast.simulated.length > 0 ? (
          <Badge variant="warning">
            <BadgeText>{t('money.simulated')}</BadgeText>
          </Badge>
        ) : null}
      </View>
    </View>
  );
}

/** The overview on its way: a two-line headline over its badge. */
export function ForecastOverviewSkeleton() {
  return (
    <Skeleton className="gap-2">
      <Bone className="h-[34px]" />
      <Bone className="h-[34px] w-1/2" />
      <Bone className="h-6 w-32" />
    </Skeleton>
  );
}
