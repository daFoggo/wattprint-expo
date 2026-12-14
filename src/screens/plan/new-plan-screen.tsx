import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Banner } from '@/components/shared/banner';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { RadioRow } from '@/components/shared/radio-row';
import { SegmentedControl } from '@/components/shared/segmented-control';
import { SheetHeader } from '@/components/shared/sheet-header';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { PreviewState } from '@/components/states/preview-state';
import { ActionsheetScrollView } from '@/components/ui/actionsheet';
import { BottomSheet } from '@/components/shared/bottom-sheet';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import {
  billForecastQuery,
  deviceForecastsQuery,
  currentBillQuery,
} from '@/features/billing/queries';
import { useBillingCycleRefresh } from '@/features/billing/hooks/use-billing-day';
import { useVietnamDay } from '@/hooks/use-vietnam-day';
import { NumberStepper } from '@/components/shared/number-stepper';
import { adviceLabel } from '@/features/devices/advice';
import { PlanActionPick } from '@/screens/plan/components/plan-action-pick';
import { useCreatePlan } from '@/features/plan/hooks/use-plan-mutations';
import {
  adviceRange,
  alwaysOnKwh,
  alwaysOnPresets,
  alwaysOnSteps,
  standbyCut,
  stepperToCut,
  billFor,
  detectable,
  preselected,
  saving,
  tierOf,
  type Tier,
} from '@/features/plan/math';
import { planStartOptions } from '@/features/plan/presentation';
import { planBasisQuery, planQuery } from '@/features/plan/queries';
import type { PlanActionInput, PlanBasis } from '@/features/plan/schemas';
import { backgroundLoad } from '@/features/energy/days';
import { dailyStatsQuery } from '@/features/energy/queries';
import { ApiError, errorCode, errorMessage } from '@/lib/errors';
import { formatCurrency, formatNumber, formatVnDayLabel } from '@/lib/format';
import { DAY_MS, vnMidnight } from '@/lib/time';

import { PlanPage, usePlanHome } from '@/screens/plan/components/plan-page';
import { PlanProgress } from '@/screens/plan/components/plan-progress';
import { SAMPLE_PLAN_AS_OF, samplePlan } from './sample';

const MAX_ACTIONS = 3;
const ALWAYS_ON = 'always_on';

type Opportunity = {
  id: string;
  name?: string;
  avoidsTier?: number | null;
  range: { low: number; high: number };
  action: PlanActionInput;
};

/** The hint, then `PlanActionPick` cards. */
function NewPlanSkeleton() {
  const { t } = useTranslation();
  return (
    <>
      <Text className="text-muted-foreground">{t('plan.pick', { count: MAX_ACTIONS })}</Text>
      <Skeleton className="gap-3">
        {[0, 1, 2].map((card) => (
          <View key={card} className="bg-card flex-row items-center gap-3 rounded-3xl p-4">
            <View className="flex-1 gap-2">
              <Bone className="h-6 w-32" />
              <Bone className="h-5 w-48" />
              <View className="flex-row gap-2">
                <Bone className="h-6 w-24" />
                <Bone className="h-6 w-16" />
              </View>
            </View>
            <Bone className="size-6" />
          </View>
        ))}
      </Skeleton>
    </>
  );
}

/** The footer card: the start date row and the begin button. */
function NewPlanFooterSkeleton() {
  const { t } = useTranslation();
  return (
    <Card>
      <ListGroup>
        <ListRow
          title={t('plan.startDate')}
          trailing="chevron"
          value={
            <Skeleton>
              <Bone className="h-6 w-20" />
            </Skeleton>
          }
        />
      </ListGroup>
      <Button isDisabled>
        <ButtonText>{t('plan.begin', { count: 0, max: MAX_ACTIONS })}</ButtonText>
      </Button>
    </Card>
  );
}

export function NewPlan({ add }: { add: string[] }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const { homeId, home, problem } = usePlanHome();
  const enabled = Boolean(homeId);
  const current = useQuery({ ...planQuery(homeId), enabled });
  const needsPlan = enabled && current.data === null;
  const basis = useQuery({ ...planBasisQuery(homeId), enabled: needsPlan });
  const bill = useQuery({ ...currentBillQuery(), enabled: needsPlan });
  const today = useVietnamDay();
  useBillingCycleRefresh(today, bill.data?.periodEnd);
  const { refetch: refreshBasis } = basis;
  const basisEnd = basis.data?.periodEnd;
  useEffect(() => {
    if (needsPlan && basisEnd && today > basisEnd) void refreshBasis();
  }, [basisEnd, needsPlan, refreshBasis, today]);
  const forecast = useQuery({ ...billForecastQuery(), enabled: needsPlan });
  const devices = useQuery({ ...deviceForecastsQuery(), enabled: needsPlan });
  const baseline = useQuery({
    ...dailyStatsQuery(homeId, false),
    enabled: needsPlan && home?.detail === 'hourly',
  });
  const usesBaseline = home?.detail === 'hourly';
  const required = [current, basis, bill, forecast, devices];
  const queries = [...required, ...(usesBaseline ? [baseline] : [])];
  const tasks = (needsPlan ? queries : [current]).map((query) => () => query.refetch());
  const failure = required.find((query) => query.isError && query.data === undefined);
  const next = forecast.data?.periodEnd === basisEnd ? forecast.data?.next : null;
  const title = next ? t('plan.avoidTier', { tier: next.tier }) : t('plan.newTitle');
  const unavailable =
    basis.data !== undefined &&
    (basis.data === null || bill.data === null || forecast.data === null);
  const noTariff =
    basis.error instanceof ApiError &&
    basis.error.status === 404 &&
    errorCode(basis.error) === 'tariff_not_found';
  const pending = required.some((query) => query.data === undefined && !query.isError);
  if (
    !homeId ||
    current.data ||
    noTariff ||
    unavailable ||
    failure ||
    pending ||
    !basis.data ||
    !bill.data ||
    !forecast.data ||
    !devices.data
  ) {
    const state = !homeId ? (
      problem
    ) : current.data ? (
      <EmptyState title={t('plan.running')}>
        <Button onPress={() => router.dismissTo('/plan')}>
          <ButtonText>{t('plan.title')}</ButtonText>
        </Button>
      </EmptyState>
    ) : noTariff ? (
      <EmptyState title={t('plan.refused.tariff_not_found')} />
    ) : unavailable ? (
      <PreviewState title={t('plan.noBasis')}>
        <View className="gap-3">
          <PlanProgress plan={samplePlan(t)} asOf={SAMPLE_PLAN_AS_OF} />
        </View>
      </PreviewState>
    ) : failure ? (
      <ErrorState error={failure.error} onRetry={() => void failure.refetch()} />
    ) : queries.some((query) => query.fetchStatus === 'paused') ? (
      <OfflineState />
    ) : null;
    return (
      <PlanPage
        title={title}
        backIcon="close"
        tasks={homeId ? tasks : []}
        footer={state ? undefined : <NewPlanFooterSkeleton />}
      >
        {state ?? <NewPlanSkeleton />}
      </PlanPage>
    );
  }

  if (
    bill.data.periodEnd !== basis.data.periodEnd ||
    forecast.data.periodEnd !== basis.data.periodEnd ||
    forecast.data.periodStart !== bill.data.periodStart ||
    basis.data.periodEnd < today
  ) {
    return (
      <PlanPage title={title} backIcon="close" tasks={tasks}>
        <EmptyState title={t('money.forecastCycleMismatch')} />
      </PlanPage>
    );
  }
  const advice: Opportunity[] =
    devices.data.status === 'available' && devices.data.data.periodEnd === basis.data.periodEnd
      ? devices.data.data.devices.flatMap((device) =>
          device.advice.map((item) => ({
            id: `${device.deviceId}.${item.key}`,
            name: device.name,
            avoidsTier: item.avoidsTier,
            range: adviceRange(item.savedKwh, device.errorPct) ?? {
              low: item.savedKwh,
              high: item.savedKwh,
            },
            action: {
              device_id: device.deviceId,
              key: item.key,
              label: adviceLabel(item, locale, t),
              kwh: item.savedKwh,
              amount: item.savedAmount,
              baseline: device.explain?.usualKwhDay ?? null,
              watts: null,
            },
          })),
        )
      : [];
  const currentBaseline = usesBaseline ? baseline.data : undefined;
  return (
    <PlanBuilder
      key={homeId}
      homeId={homeId}
      title={title}
      add={add}
      advice={advice}
      basis={basis.data}
      today={today}
      forecast={forecast.data.kwh}
      tiers={bill.data.tiers.map(({ fromKwh, toKwh, price }) => ({
        from_kwh: fromKwh,
        to_kwh: toKwh,
        price_per_kwh: price,
      }))}
      vat={bill.data.vatRate}
      load={currentBaseline ? backgroundLoad(currentBaseline.baseline, currentBaseline.now) : null}
      tasks={tasks}
      refreshError={queries.find((query) => query.isError)?.error}
    />
  );
}

function PlanBuilder({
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
  const duration = Math.max(
    1,
    Math.round((Date.parse(basis.periodEnd) - Date.parse(today)) / DAY_MS) + 1,
  );
  const standbyKwh = alwaysOnKwh(watts, duration);
  const opportunities = steps
    ? [
        ...advice,
        {
          id: ALWAYS_ON,
          range: { low: standbyKwh, high: standbyKwh },
          action: {
            device_id: null,
            key: ALWAYS_ON,
            label: t('plan.standby'),
            kwh: standbyKwh,
            amount: saving(forecast, standbyKwh, tiers, vat),
            baseline: load,
            watts,
          },
        } satisfies Opportunity,
      ]
    : advice;
  const selected = opportunities.filter(({ id }) => picked.includes(id));
  const sum = (take: (item: Opportunity) => number) =>
    selected.reduce((total, item) => total + take(item), 0);
  const delta = sum(({ action }) => action.kwh);
  const tier = tierOf(forecast, tiers);
  const avoidsTier = tierOf(forecast - delta, tiers) < tier;
  const signal = detectable(delta / duration, basis.sigma, duration);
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
                  {range(
                    sum(({ range }) => range.low),
                    sum(({ range }) => range.high),
                  )}
                </Text>
                <Text>
                  {t('plan.approxMoney', {
                    money: formatCurrency(saving(forecast, delta, tiers, vat), locale, 'VND'),
                  })}
                </Text>
              </View>
            ) : null}
            {selected.length > 0 ? (
              <Text size="sm" className="text-muted-foreground">
                {t('plan.billBeforeAfter', {
                  kwh: number(delta),
                  before: vnd(billFor(forecast, tiers, vat)),
                  after: vnd(billFor(Math.max(0, forecast - delta), tiers, vat)),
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
              <ListRow
                title={t('plan.startDate')}
                value={dateLabel(startOn)}
                onPress={() => setDateOpen(true)}
              />
            </ListGroup>
            <Button
              isDisabled={delta <= 0 || create.isPending}
              onPress={() => {
                void create
                  .mutateAsync({ start_on: startOn, actions: selected.map(({ action }) => action) })
                  .then(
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
            <BottomSheet open={dateOpen} onClose={() => setDateOpen(false)} handle="hidden">
              <SheetHeader
                title={t('plan.startDate')}
                closeLabel={t('plan.close')}
                onClose={() => setDateOpen(false)}
              />
              <ActionsheetScrollView className="w-full">
                {dates.map((date) => (
                  <RadioRow
                    key={date}
                    title={dateLabel(date)}
                    selected={startOn === date}
                    onPress={() => {
                      setStart(date);
                      setDateOpen(false);
                    }}
                  />
                ))}
              </ActionsheetScrollView>
            </BottomSheet>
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
                <>
                  <NumberStepper
                    value={watts - steps.min}
                    label={t('now.watts', { value: number(watts) })}
                    step={5}
                    decreaseLabel={t('alerts.add.decrease')}
                    increaseLabel={t('alerts.add.increase')}
                    onChange={(value) => setCut(stepperToCut(steps, value))}
                  />
                  <SegmentedControl
                    value={String(watts)}
                    onChange={(value) => setCut(Number(value))}
                    options={[
                      ...new Set([
                        steps?.value ?? watts,
                        ...alwaysOnPresets(load).map((p) => p.watts),
                      ]),
                    ]
                      .sort((a, b) => a - b)
                      .map((value) => ({
                        value: String(value),
                        label: t('now.watts', { value: number(value) }),
                      }))}
                  />
                </>
              ) : null}
            </View>
          ))}
        </>
      )}
    </PlanPage>
  );
}
