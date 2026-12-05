import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { CartesianChart, Line } from 'victory-native';

import { Headline, HeadlineEm } from '@/components/headline';
import { SegmentedControl } from '@/components/segmented-control';
import { Legend } from '@/components/stack-bar';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useChartBarColor } from '@/features/energy/hooks/use-chart-bar-color';
import { useStopPlan } from '@/features/plan/hooks/use-plan-mutations';
import type { RunningPlan } from '@/features/plan/schemas';
import { formatMoneyShort } from '@/lib/format';
import { toCssColor } from '@/lib/nav-theme';

import { PlanDeviceResults } from './plan-device-results';

export function PlanProgress({ plan }: { plan: RunningPlan }) {
  const { t, i18n } = useTranslation();
  const [week, setWeek] = useState(String(Math.max(0, plan.weeks.length - 1)));
  const { mutate, isPending, error } = useStopPlan();
  const color = useChartBarColor();
  const grid = useCSSVariable('--grid');
  const targetColor = typeof grid === 'string' ? toCssColor(grid) : color;
  const weekIndex = Number(week);
  const days = plan.weeks[weekIndex]?.days ?? [];
  const previous = plan.weeks
    .slice(0, weekIndex)
    .flatMap(({ days }) => days)
    .reduce((total, day) => total + day.saved, 0);
  const data = [{ day: 0, saved: previous, target: plan.target }];
  for (const [index, day] of days.entries()) {
    data.push({ day: index + 1, saved: data[index].saved + day.saved, target: plan.target });
  }
  const money = (value: number) => formatMoneyShort(value, i18n.language);
  const values = { saved: money(plan.saved), target: money(plan.target) };

  return (
    <>
      <Headline>
        <Trans i18nKey="plan.progress" values={values} components={{ em: <HeadlineEm /> }} />
      </Headline>
      <Card className="gap-4">
        {days.length ? (
          <View
            className="h-64"
            accessible
            accessibilityRole="image"
            accessibilityLabel={t('plan.progressChart', {
              saved: money(data.at(-1)?.saved ?? 0),
              target: values.target,
            })}
          >
            <CartesianChart
              data={data}
              xKey="day"
              yKeys={['saved', 'target']}
              domain={{ y: [0, Math.max(1, plan.target, data.at(-1)?.saved ?? 0)] }}
              padding={8}
            >
              {({ points }) => (
                <>
                  {targetColor ? (
                    <Line points={points.target} color={targetColor} strokeWidth={1} />
                  ) : null}
                  {color ? <Line points={points.saved} color={color} strokeWidth={3} /> : null}
                </>
              )}
            </CartesianChart>
          </View>
        ) : (
          <EmptyState title={t('plan.noSavings')} />
        )}
        {days.length ? (
          <Legend
            items={[
              {
                key: 'saved',
                label: t('plan.saved'),
                value: money(data.at(-1)?.saved ?? 0),
                tone: 'primary-strong',
              },
              { key: 'target', label: t('plan.target'), value: values.target, tone: 'grid' },
            ]}
          />
        ) : null}
        {plan.weeks.length > 1 ? (
          <SegmentedControl
            value={week}
            options={plan.weeks.map((_, index) => ({
              value: String(index),
              label: t('plan.week', { number: index + 1 }),
            }))}
            onChange={setWeek}
          />
        ) : null}
      </Card>
      <Button
        variant="outline"
        isDisabled={isPending}
        delayLongPress={1000}
        onLongPress={() => mutate()}
        accessibilityActions={[{ name: 'longpress', label: t('plan.stop') }]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === 'longpress' && !isPending) mutate();
        }}
      >
        <ButtonText>{t('plan.stop')}</ButtonText>
      </Button>
      {error ? <ErrorState error={error} /> : null}
      {plan.devices.length ? <PlanDeviceResults results={plan.devices} /> : null}
    </>
  );
}
