import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BarChart } from '@/components/bar-chart';
import { Headline, HeadlineEm } from '@/components/headline';
import { EmptyState } from '@/components/states/empty-state';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { currentBillQuery } from '@/features/billing/queries';
import { standbyQuery } from '@/features/energy/queries';
import type { Home } from '@/features/household/schemas';
import { planQuery } from '@/features/plan/queries';
import { formatMoneyShort, formatNumber } from '@/lib/format';

import { StatsDetail, StatsHome, StatsQuery } from './stats-layout';

export function Standby() {
  const { t } = useTranslation();
  return (
    <StatsDetail title={t('stats.standby')}>
      <StatsHome>{({ detail }) => <StandbyContent detail={detail} />}</StatsHome>
    </StatsDetail>
  );
}

function StandbyContent({ detail }: { detail: Home['detail'] }) {
  const { t, i18n } = useTranslation();
  const standby = useQuery(standbyQuery());
  const bill = useQuery(currentBillQuery());
  const { data: plan } = useQuery(planQuery());
  const suggestion = plan?.suggestions.find(({ kind }) => kind === 'standby');
  const dayLabel = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', timeZone: 'UTC' });

  return (
    <StatsQuery query={standby}>
      {({ watts, daily }) =>
        daily.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <View className="gap-1">
              <StatsQuery query={bill}>
                {({ costToDate, kwhToDate }) =>
                  kwhToDate > 0 ? (
                    <Headline>
                      <HeadlineEm>
                        {t('stats.monthlyCost', {
                          money: formatMoneyShort(
                            (watts / 1000) * 720 * (costToDate / kwhToDate),
                            i18n.language,
                          ),
                        })}
                      </HeadlineEm>
                    </Headline>
                  ) : null
                }
              </StatsQuery>
              <Text size="sm" className="text-muted-foreground">
                {detail === 'daily'
                  ? t('stats.daily')
                  : t('stats.watts', { value: formatNumber(watts, i18n.language) })}
              </Text>
            </View>
            <Text size="xs" className="text-muted-foreground">
              {t('stats.kwh')}
            </Text>
            <BarChart
              bars={daily.map(({ date, kwh }, index) => ({
                key: date,
                value: kwh,
                label: dayLabel.format(new Date(date)),
                current: index === daily.length - 1,
              }))}
              accessibilityLabel={t('stats.standbyChart', {
                value: formatNumber(
                  daily.reduce((total, { kwh }) => total + kwh, 0),
                  i18n.language,
                  {
                    maximumFractionDigits: 1,
                  },
                ),
              })}
            />
            {suggestion ? (
              <Button
                onPress={() => router.push({ pathname: '/plan', params: { pick: suggestion.id } })}
              >
                <ButtonText>{t('stats.reduceStandby')}</ButtonText>
              </Button>
            ) : null}
          </>
        )
      }
    </StatsQuery>
  );
}
