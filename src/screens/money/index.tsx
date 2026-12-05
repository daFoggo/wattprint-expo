import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BarChart } from '@/components/bar-chart';
import { CollapsingScrollView } from '@/components/collapsing-scroll-view';
import { EyebrowCard } from '@/components/eyebrow-card';
import { Headline } from '@/components/headline';
import { SegmentedControl } from '@/components/segmented-control';
import { Legend, StackBar, type Tone } from '@/components/stack-bar';
import { EmptyState } from '@/components/states/empty-state';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { BillTierLadder } from '@/features/billing/components/bill-tier-ladder';
import { currentBillQuery, pastBillsQuery } from '@/features/billing/queries';
import { devicesQuery } from '@/features/devices/queries';
import { homeQuery } from '@/features/household/queries';
import { planQuery } from '@/features/plan/queries';
import { formatCurrency, formatMoneyShort, formatNumber } from '@/lib/format';
import { HeaderActions } from '@/screens/app-header/header-actions';
import { BillingQueryState } from '@/screens/bill/billing-query-state';
import { NoHome } from '@/screens/no-home';
import { withMoney } from '@/screens/shared/device-money';

import { formatAmount } from './format-amount';
import { PlanCard } from './plan-card';

const deviceTones: readonly Tone[] = ['primary-strong', 'primary', 'grid'];

export function Money() {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<'devices' | 'tiers'>('devices');
  const home = useQuery(homeQuery());
  const current = useQuery({ ...currentBillQuery(), enabled: !!home.data });
  const devices = useQuery({ ...devicesQuery(), enabled: !!home.data });
  const plan = useQuery({ ...planQuery(), enabled: !!home.data });
  const history = useQuery({ ...pastBillsQuery(), enabled: !!home.data });
  const bill = current.data;
  const locale = i18n.language;
  let content;

  if (home.data === null) {
    content = <NoHome />;
  } else if (!home.data || !bill) {
    content = <BillingQueryState queries={[home, current]} />;
  } else if (bill.kwhToDate === 0 && bill.missingData) {
    content = <EmptyState title={t('bill.noReadings')} />;
  } else {
    const change = bill.previousSameDayCost
      ? (bill.costToDate - bill.previousSameDayCost) / bill.previousSameDayCost
      : null;
    const tier = bill.tiers.find(({ index }) => index === bill.tier);
    const ranked = devices.data ? withMoney(devices.data, bill) : [];
    const top = ranked.slice(0, deviceTones.length);
    const grouped = top.map(({ id, cost, name, confidence }, index) => ({
      key: id,
      value: cost,
      label: name,
      tone: deviceTones[index],
      amount: `${confidence === 'low' ? '≈' : ''}${formatAmount(cost, locale)}`,
    }));
    if (ranked.length > top.length) {
      // From the bill, not the rounded rows, so the legend adds up to the headline.
      const remaining = Math.max(0, bill.costToDate - top.reduce((sum, { cost }) => sum + cost, 0));
      grouped.push({
        key: 'remaining',
        value: remaining,
        label: t('money.remaining'),
        tone: 'neutral',
        amount: formatAmount(remaining, locale),
      });
    }
    const periods = history.data?.slice(-5);
    const lastBill = periods?.at(-1);

    content = (
      <>
        <SegmentedControl
          value={mode}
          options={[
            { value: 'devices', label: t('tabs.devices') },
            { value: 'tiers', label: t('money.tariffTiers') },
          ]}
          onChange={setMode}
        />
        {mode === 'devices' ? (
          <Card className="gap-3">
            <View>
              <Headline>{formatMoneyShort(bill.costToDate, locale)}</Headline>
              {change !== null ? (
                <Text size="sm" className="text-muted-foreground">
                  {t(change === 0 ? 'money.same' : change < 0 ? 'money.less' : 'money.more', {
                    delta: formatNumber(Math.abs(change), locale, {
                      style: 'percent',
                      maximumFractionDigits: 1,
                    }),
                  })}
                </Text>
              ) : null}
              {home.data.detail === 'daily' ? (
                <Text size="sm" className="text-muted-foreground">
                  {t('money.daily')}
                </Text>
              ) : null}
            </View>
            {!devices.data ? (
              <BillingQueryState queries={[devices]} />
            ) : grouped.length === 0 ? (
              <EmptyState title={t('money.noDevices')} className="flex-none bg-card p-0" />
            ) : (
              <>
                <StackBar segments={grouped} accessibilityLabel={t('money.deviceChart')} />
                <Legend
                  items={grouped.map(({ amount, ...item }) => ({ ...item, value: amount }))}
                />
              </>
            )}
          </Card>
        ) : (
          <EyebrowCard eyebrow={t('money.currentBill')} href="/bill">
            <View className="gap-2">
              {tier ? (
                <Text size="lg" bold>
                  {t('money.tierPrice', {
                    tier: tier.index,
                    price: formatCurrency(tier.price, locale, 'VND'),
                  })}
                </Text>
              ) : null}
              {home.data.detail === 'daily' ? (
                <Text size="sm" className="text-muted-foreground">
                  {t('money.daily')}
                </Text>
              ) : null}
              <BillTierLadder bill={bill} />
            </View>
          </EyebrowCard>
        )}
        {!plan.data ? (
          <BillingQueryState queries={[plan]} />
        ) : (
          <PlanCard bill={bill} plan={plan.data} />
        )}
        {!periods ? (
          <BillingQueryState queries={[history]} />
        ) : (
          <EyebrowCard eyebrow={t('money.periods')} href="/bill/history">
            <View className="gap-3">
              {lastBill ? (
                <Text size="lg" bold>
                  {t('money.previousBill', { cost: formatMoneyShort(lastBill.cost, locale) })}
                </Text>
              ) : null}
              <BarChart
                accessibilityLabel={t('bill.historyChart')}
                bars={[
                  ...periods.map(({ periodStart, cost }) => ({ key: periodStart, value: cost })),
                  {
                    key: bill.periodStart,
                    value: bill.forecastCost,
                    used: bill.costToDate,
                    projected: true,
                  },
                ]}
              />
            </View>
          </EyebrowCard>
        )}
      </>
    );
  }

  return (
    <CollapsingScrollView
      title={t('tabs.money')}
      action={<HeaderActions />}
      contentContainerClassName="grow gap-3 px-4 pb-4"
    >
      {content}
    </CollapsingScrollView>
  );
}
