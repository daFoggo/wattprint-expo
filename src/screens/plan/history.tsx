import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EmptyState } from '@/components/states/empty-state';
import { Card } from '@/components/ui/card';
import { ChevronRightIcon, Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { planHistoryQuery } from '@/features/plan/queries';
import { formatMoneyShort } from '@/lib/format';

import { formatPlanPeriod, planDateFormatter } from './plan-dates';
import { PlanQueryContent, PlanScreen } from './plan-screen';

export function PlanHistory() {
  const { t } = useTranslation();
  return (
    <PlanScreen
      title={t('plan.historyTitle')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/plan'))}
    >
      <HistoryList />
    </PlanScreen>
  );
}

function HistoryList() {
  const { t, i18n } = useTranslation();
  const query = useQuery(planHistoryQuery());
  const format = planDateFormatter(i18n.language);
  return (
    <PlanQueryContent query={query}>
      {(items) =>
        items.length ? (
          <Card className="gap-2">
            {items.map(({ id, startDate, endDate, saved, mine }) => {
              const period = formatPlanPeriod(format, startDate, endDate);
              const amount = formatMoneyShort(saved, i18n.language);
              return (
                <Pressable
                  key={id}
                  className="min-h-14 flex-row items-center gap-3"
                  accessibilityRole="button"
                  accessibilityLabel={`${period}, ${amount}${mine ? '' : `, ${t('plan.sample')}`}`}
                  onPress={() => router.push({ pathname: '/plan/[id]', params: { id } })}
                >
                  <View className="flex-1">
                    <Text>{period}</Text>
                    {mine ? null : (
                      <Text size="xs" className="text-muted-foreground">
                        {t('plan.sample')}
                      </Text>
                    )}
                  </View>
                  <Text bold className="text-primary-strong">
                    {amount}
                  </Text>
                  <Icon as={ChevronRightIcon} className="text-muted-foreground" />
                </Pressable>
              );
            })}
          </Card>
        ) : (
          <EmptyState title={t('plan.historyEmpty')} />
        )
      }
    </PlanQueryContent>
  );
}
