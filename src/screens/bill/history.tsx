import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BarChart } from '@/components/bar-chart';
import { EmptyState } from '@/components/states/empty-state';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { pastBillsQuery } from '@/features/billing/queries';
import { homeQuery } from '@/features/household/queries';
import { formatMoneyShort, formatNumber } from '@/lib/format';
import { NoHome } from '@/screens/no-home';

import { BillPage } from './bill-page';
import { BillingQueryState } from './billing-query-state';

export function BillHistory() {
  const { t, i18n } = useTranslation();
  const home = useQuery(homeQuery());
  const history = useQuery({ ...pastBillsQuery(), enabled: !!home.data });
  const locale = i18n.language;
  let content;

  if (home.data === null) {
    content = <NoHome />;
  } else if (!home.data || !history.data) {
    content = <BillingQueryState queries={[home, history]} />;
  } else if (history.data.length === 0) {
    content = <EmptyState title={t('bill.noHistory')} />;
  } else {
    const month = new Intl.DateTimeFormat(locale, { month: 'numeric', timeZone: 'UTC' });
    const period = new Intl.DateTimeFormat(locale, {
      month: '2-digit',
      year: 'numeric',
      timeZone: 'UTC',
    });
    content = (
      <>
        <Card>
          <BarChart
            accessibilityLabel={t('bill.historyChart')}
            bars={history.data.map(({ periodStart, periodEnd, cost }) => ({
              key: periodStart,
              value: cost,
              label: month.format(Date.parse(periodEnd)),
            }))}
          />
        </Card>
        <Card className="gap-4">
          {history.data
            .slice()
            .reverse()
            .map(({ periodStart, periodEnd, cost, kwh }) => (
              <View key={periodStart} className="flex-row items-center justify-between gap-3">
                <View className="flex-1 gap-1">
                  <Text bold>{period.format(Date.parse(periodEnd))}</Text>
                  <Text size="sm" className="text-muted-foreground">
                    {t('bill.kwh', {
                      value: formatNumber(kwh, locale, { maximumFractionDigits: 1 }),
                    })}
                  </Text>
                </View>
                <Text bold className="tabular-nums">
                  {formatMoneyShort(cost, locale)}
                </Text>
              </View>
            ))}
        </Card>
      </>
    );
  }

  return <BillPage title={t('bill.history')}>{content}</BillPage>;
}
