import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import {
  ALWAYS_ON,
  MAX_ACTIONS,
  buildCreatePlanInput,
  remainingPlanDays,
  standbyOpportunity,
  summarizeSelection,
  type Opportunity,
} from '@/features/plan/builder';
import { Banner } from '@/components/shared/banner';
import { ActionRow, ListGroup } from '@/components/shared/list-group';
import { EmptyState } from '@/components/states/empty-state';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { PlanActionPick } from '@/screens/plan/components/plan-action-pick';
import { useCreatePlan } from '@/features/plan/hooks/use-plan-mutations';
import { alwaysOnSteps, standbyCut, preselected, type Tier } from '@/features/plan/math';
import { planStartOptions } from '@/features/plan/presentation';
import type { PlanBasis } from '@/features/plan/schemas';
import { errorCode, errorMessage } from '@/lib/errors';
import { formatCurrency, formatNumber, formatVnDayLabel } from '@/lib/format';
import { vnMidnight } from '@/lib/time';
import { PlanPage } from '@/screens/plan/components/plan-page';

import { StandbyCutPicker } from './standby-cut-picker';
import { StartDateSheet } from './start-date-sheet';

export function PlanBuilder({
  homeId,
  title,
  basis,
  today,
  forecast,
  tiers,
  vat,
  load,
  advice,
  add,
  tasks,
  refreshError,
}: {
  homeId: string;
  title: string;
  basis: PlanBasis;
  today: string;
  forecast: number;
  tiers: Tier[];
  vat: number;
  load: number | null;
  advice: Opportunity[];
  add: string[];
  tasks: Parameters<typeof PlanPage>[0]['tasks'];
  refreshError: unknown;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const create = useCreatePlan(homeId);
  const [initial] = useState(() => preselected(add, advice, MAX_ACTIONS));
  const [picked, setPicked] = useState(initial.picked);
  const [dateOpen, setDateOpen] = useState(false);
  const [start, setStart] = useState<string>();
  const steps = alwaysOnSteps(load);
  const [cut, setCut] = useState<number>();
  const watts = steps ? standbyCut(steps, cut) : 0;
  const dates = planStartOptions(basis.earliestStart, basis.periodEnd, vnMidnight(today));
  const startOn = start && dates.includes(start) ? start : dates[0];
  const duration = remainingPlanDays(today, basis.periodEnd);
  const opportunities = steps
    ? [
        ...advice,
        standbyOpportunity(watts, duration, t('plan.standby'), load, forecast, tiers, vat),
      ]
    : advice;
  const summary = summarizeSelection(
    opportunities,
    picked,
    forecast,
    tiers,
    vat,
    duration,
    basis.sigma,
  );
  const { selected, delta, tier, avoidsTier, signal } = summary;
  const number = (value: number) => formatNumber(value, locale, { maximumFractionDigits: 1 });
  const range = (low: number, high: number) =>
    number(low) === number(high)
      ? t('plan.kwh', { kwh: number(low) })
      : t('plan.range', { low: number(low), high: number(high) });
  const vnd = (amount: number) => formatCurrency(amount, locale, 'VND');
  const dateLabel = (date: string) =>
    date === today ? t('plan.today') : formatVnDayLabel(date, locale);
  const toggle = (id: string) =>
    setPicked((ids) =>
      ids.includes(id)
        ? ids.filter((item) => item !== id)
        : ids.length < MAX_ACTIONS
          ? [...ids, id]
          : ids,
    );
  const failCode = [
    'bad_actions',
    'bad_start',
    'plan_exists',
    'no_forecast',
    'tariff_not_found',
  ].find((code) => errorCode(create.error) === code);
  return (
    <PlanPage
      title={title}
      backIcon="close"
      tasks={tasks}
      footer={
        opportunities.length && startOn ? (
          <Card>
            {create.isError ? (
              <Banner tone="error">
                {failCode ? t(`plan.refused.${failCode}`) : errorMessage(create.error, t)}
              </Banner>
            ) : null}
            {selected.length > 0 ? (
              <View className="flex-row flex-wrap items-center justify-between gap-2">
                <Text size="xl" bold>
                  {range(summary.low, summary.high)}
                </Text>
                <Text>
                  {t('plan.approxMoney', {
                    money: vnd(summary.amount),
                  })}
                </Text>
              </View>
            ) : null}
            {selected.length > 0 ? (
              <Text size="sm" className="text-muted-foreground">
                {t('plan.billBeforeAfter', {
                  kwh: number(delta),
                  before: vnd(summary.before),
                  after: vnd(summary.after),
                })}
              </Text>
            ) : null}
            {selected.length > 0 && (avoidsTier || signal !== null) ? (
              <View className="flex-row flex-wrap gap-2">
                {avoidsTier ? (
                  <Badge variant="success">
                    <BadgeText>{t('plan.avoidsTierResult', { tier })}</BadgeText>
                  </Badge>
                ) : null}
                {signal !== null ? (
                  <Badge variant={signal < 1 ? 'warning' : 'success'}>
                    <BadgeText>{t(signal < 1 ? 'plan.lowSignal' : 'plan.clearSignal')}</BadgeText>
                  </Badge>
                ) : null}
              </View>
            ) : null}
            <ListGroup>
              <ActionRow
                title={t('plan.startDate')}
                value={dateLabel(startOn)}
                onPress={() => setDateOpen(true)}
              />
            </ListGroup>
            <Button
              isDisabled={delta <= 0 || create.isPending}
              onPress={() => {
                void create.mutateAsync(buildCreatePlanInput(startOn, selected)).then(
                  () => router.dismissTo('/plan'),
                  () => {},
                );
              }}
            >
              {create.isPending ? <ButtonSpinner /> : null}
              <ButtonText>
                {t('plan.begin', { count: selected.length, max: MAX_ACTIONS })}
              </ButtonText>
            </Button>
            <StartDateSheet
              open={dateOpen}
              onClose={() => setDateOpen(false)}
              dates={dates}
              selected={startOn}
              dateLabel={dateLabel}
              onSelect={setStart}
            />
          </Card>
        ) : null
      }
    >
      {refreshError ? <Banner tone="error">{errorMessage(refreshError, t)}</Banner> : null}
      {initial.gone > 0 ? <Banner tone="info">{t('plan.adviceGone')}</Banner> : null}
      {opportunities.length === 0 || !startOn ? (
        <EmptyState title={t('plan.noAdvice')} />
      ) : (
        <>
          <Text className="text-muted-foreground">{t('plan.pick', { count: MAX_ACTIONS })}</Text>
          {opportunities.map((item) => (
            <View key={item.id} className="gap-2">
              <PlanActionPick
                title={item.name ?? item.action.label}
                subtitle={[
                  item.name ? item.action.label : null,
                  t('plan.approxMoney', { money: vnd(item.action.amount) }),
                  item.avoidsTier ? t('plan.avoidsTierResult', { tier: item.avoidsTier }) : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                range={range(item.range.low, item.range.high)}
                duration={t('plan.days', { count: duration })}
                selected={picked.includes(item.id)}
                disabled={
                  create.isPending || (picked.length >= MAX_ACTIONS && !picked.includes(item.id))
                }
                onPress={() => toggle(item.id)}
              />
              {item.id === ALWAYS_ON && picked.includes(ALWAYS_ON) && load !== null && steps ? (
                <StandbyCutPicker watts={watts} load={load} steps={steps} onChange={setCut} />
              ) : null}
            </View>
          ))}
        </>
      )}
    </PlanPage>
  );
}
