import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Trans, useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Headline, HeadlineEm } from '@/components/headline';
import { EmptyState } from '@/components/states/empty-state';
import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress, ProgressFilledTrack } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { BillTierLadder } from '@/features/billing/components/bill-tier-ladder';
import { currentBillQuery } from '@/features/billing/queries';
import { homeQuery } from '@/features/household/queries';
import { formatMoneyShort, formatNumber } from '@/lib/format';
import { NoHome } from '@/screens/no-home';

import { BillPage } from './bill-page';
import { BillingQueryState } from './billing-query-state';
import { TierCharges } from './tier-charges';

export function Bill() {
  const { t, i18n } = useTranslation();
  const home = useQuery(homeQuery());
  const current = useQuery({ ...currentBillQuery(), enabled: !!home.data });
  const bill = current.data;
  const shortMoney = (cost: number) => formatMoneyShort(cost, i18n.language);
  let content;

  if (home.data === null) {
    content = <NoHome />;
  } else if (!home.data || !bill) {
    content = <BillingQueryState queries={[home, current]} />;
  } else if (bill.kwhToDate === 0 && bill.missingData) {
    content = <EmptyState title={t('bill.noReadings')} />;
  } else {
    const dayProgress = t('bill.dayProgress', {
      day: formatNumber(bill.day, i18n.language),
      days: formatNumber(bill.days, i18n.language),
    });
    content = (
      <>
        <Card className="gap-4">
          <View className="gap-1">
            <Headline>
              <Trans
                i18nKey="bill.forecast"
                values={{ cost: shortMoney(bill.forecastCost) }}
                components={{ em: <HeadlineEm /> }}
              />
            </Headline>
            <Text size="sm" className="text-muted-foreground">
              {t('bill.range', {
                low: shortMoney(bill.forecastLow),
                high: shortMoney(bill.forecastHigh),
              })}
            </Text>
          </View>
          <View className="gap-2">
            <Text size="sm" className="text-muted-foreground">
              {dayProgress}
            </Text>
            <Progress
              value={Math.min(100, (bill.day / bill.days) * 100)}
              accessibilityLabel={dayProgress}
            >
              <ProgressFilledTrack />
            </Progress>
          </View>
          {home.data.detail === 'daily' ? (
            <Text size="sm" className="text-muted-foreground">
              {t('money.daily')}
            </Text>
          ) : null}
          <BillTierLadder bill={bill} />
          {bill.missingData ? (
            <Text selectable size="sm" className="text-muted-foreground">
              {t('bill.missingData')}
            </Text>
          ) : null}
        </Card>
        <Button onPress={() => router.push('/plan')}>
          <ButtonText>{t('bill.planAction')}</ButtonText>
        </Button>
        <TierCharges bill={bill} />
      </>
    );
  }

  return <BillPage title={t('bill.title')}>{content}</BillPage>;
}
