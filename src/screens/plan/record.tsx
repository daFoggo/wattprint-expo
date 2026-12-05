import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Trans, useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BarChart } from '@/components/bar-chart';
import { Headline, HeadlineEm } from '@/components/headline';
import { EmptyState } from '@/components/states/empty-state';
import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import type { PlanWork } from '@/features/plan/hooks/use-plan-mutations';
import { planHistoryQuery, planRecordQuery } from '@/features/plan/queries';
import type { PlanRecord as RecordData } from '@/features/plan/schemas';
import { formatMoneyShort } from '@/lib/format';

import { formatPlanPeriod, planDateFormatter } from './plan-dates';
import { PlanDeviceResults } from './plan-device-results';
import { PlanQueryContent, PlanScreen } from './plan-screen';

export function PlanRecord({ id }: { id: string }) {
  const { t } = useTranslation();
  return (
    <PlanScreen
      title={t('plan.recordTitle')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/plan/history'))}
    >
      <RecordContent id={id} />
    </PlanScreen>
  );
}

function RecordContent({ id }: { id: string }) {
  const { t } = useTranslation();
  const query = useQuery(planRecordQuery(id));
  return (
    <PlanQueryContent
      query={query}
      notFound={
        <EmptyState title={t('plan.notFound')}>
          <Button variant="outline" onPress={() => router.replace('/plan/history')}>
            <ButtonText>{t('plan.backToHistory')}</ButtonText>
          </Button>
        </EmptyState>
      }
    >
      {(record) => <RecordDetails record={record} />}
    </PlanQueryContent>
  );
}

function RecordDetails({ record }: { record: RecordData & PlanWork }) {
  const { t, i18n } = useTranslation();
  const history = useQuery(planHistoryQuery());
  const money = (value: number) => formatMoneyShort(value, i18n.language);
  const index = history.data?.findIndex(({ id }) => id === record.id) ?? -1;
  const older = index >= 0 ? history.data?.[index + 1] : undefined;
  const newer = index > 0 ? history.data?.[index - 1] : undefined;
  const navigate = (id: string) => router.replace({ pathname: '/plan/[id]', params: { id } });
  const bars = record.weeks.map(({ days }, index) => ({
    key: String(index),
    label: t('plan.week', { number: index + 1 }),
    value: days.reduce((total, day) => total + day.saved, 0),
    current: true,
  }));

  return (
    <>
      <Headline>
        <Trans
          i18nKey="plan.progress"
          values={{ saved: money(record.saved), target: money(record.target) }}
          components={{ em: <HeadlineEm /> }}
        />
      </Headline>
      <Text size="sm" className="text-muted-foreground">
        {formatPlanPeriod(planDateFormatter(i18n.language), record.startDate, record.endDate)}
        {record.mine ? '' : ` · ${t('plan.sample')}`}
      </Text>
      <Card>
        {bars.some(({ value }) => value > 0) ? (
          <BarChart
            bars={bars}
            accessibilityLabel={bars
              .map(({ label, value }) => `${label}: ${money(value)}`)
              .join(', ')}
          />
        ) : (
          <EmptyState title={t('plan.noSavings')} />
        )}
      </Card>
      {record.actions?.length ? (
        <Card className="gap-3">
          <Text size="xs" bold className="text-primary-strong uppercase">
            {t('plan.actions')}
          </Text>
          {record.actions.map(({ id, label }) => (
            <Text key={id}>{label}</Text>
          ))}
        </Card>
      ) : null}
      {record.devices?.length ? <PlanDeviceResults results={record.devices} /> : null}
      <View className="flex-row flex-wrap justify-between gap-2">
        {older ? (
          <Button variant="outline" onPress={() => navigate(older.id)}>
            <ButtonText>{t('plan.older')}</ButtonText>
          </Button>
        ) : null}
        {newer ? (
          <Button variant="outline" onPress={() => navigate(newer.id)}>
            <ButtonText>{t('plan.newer')}</ButtonText>
          </Button>
        ) : null}
      </View>
    </>
  );
}
