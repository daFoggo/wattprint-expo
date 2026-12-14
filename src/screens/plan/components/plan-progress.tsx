import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BarChart } from '@/components/charts/bar-chart';
import { LineChart } from '@/components/charts/line-chart';
import { ListGroup, ListRow } from '@/components/shared/list-group';
import { SegmentedControl } from '@/components/shared/segmented-control';
import { EmptyState } from '@/components/states/empty-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Progress, ProgressFilledTrack } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { useVietnamDay } from '@/hooks/use-vietnam-day';
import { deviceQuery } from '@/features/devices/queries';
import { deviceVs, outcomeOf, verdict } from '@/features/plan/math';
import { planProgress, planWeeklyOutcomes } from '@/features/plan/presentation';
import type { Plan, PlanRecord } from '@/features/plan/schemas';
import { formatCurrency, formatNumber, formatVnDayLabel, vnDayKey } from '@/lib/format';
import { planTariff } from '@/lib/pricing';
import { DAY_MS } from '@/lib/time';
import type { RunningBill } from '@/features/billing/schemas';

export function PlanVerdict({ result }: { result: ReturnType<typeof verdict> }) {
  const { t } = useTranslation();
  return (
    <Badge variant={result === 'saving' ? 'success' : result === 'more' ? 'warning' : 'secondary'}>
      <BadgeText>{t(`plan.verdict.${result}`)}</BadgeText>
    </Badge>
  );
}

/** `PlanProgress` before the plan arrives: the result card, the view switch, the usage card and the actions. */
export function PlanProgressSkeleton() {
  const { t } = useTranslation();
  return (
    <>
      <Skeleton>
        <Card>
          <View className="flex-row items-center justify-between gap-2">
            <Bone className="h-5 w-28" />
            <Bone className="h-6 w-20" />
          </View>
          <Bone className="h-[42px] w-56" />
          <Bone className="h-5 w-40" />
          <Bone className="h-2 w-full" />
        </Card>
      </Skeleton>
      <SegmentedControl
        value="day"
        onChange={() => undefined}
        options={[
          { value: 'day', label: t('plan.byDay') },
          { value: 'week', label: t('plan.byWeek') },
          { value: 'actions', label: t('plan.byAction') },
        ]}
      />
      <Card>
        <Text bold>{t('plan.usage')}</Text>
        <Skeleton className="gap-3">
          <View className="h-32 flex-row items-end gap-2">
            {['h-20', 'h-28', 'h-16', 'h-24', 'h-32', 'h-20', 'h-24'].map((height, index) => (
              <Bone key={index} className={`flex-1 rounded-lg ${height}`} />
            ))}
          </View>
          <View className="flex-row justify-between">
            <Bone className="h-4 w-12" />
            <Bone className="h-4 w-12" />
          </View>
          <Bone className="h-5 w-40" />
        </Skeleton>
      </Card>
      <Skeleton>
        <ListGroup>
          {[0, 1].map((row) => (
            <View key={row} className="min-h-14 flex-row items-center gap-3 px-4 py-2">
              <View className="flex-1 gap-1">
                <Bone className="h-6 w-36" />
                <Bone className="h-5 w-44" />
              </View>
              <Bone className="h-4 w-20" />
            </View>
          ))}
        </ListGroup>
      </Skeleton>
    </>
  );
}

export function PlanProgress({
  plan,
  record,
  bill,
  labels,
  standbyW,
  asOf,
}: {
  plan: Plan;
  record?: PlanRecord;
  bill?: RunningBill | null;
  labels?: ReadonlyMap<string, string>;
  asOf?: number;
  standbyW?: number | null;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const [view, setView] = useState<'day' | 'week' | 'actions'>('day');
  const [deviceId, setDeviceId] = useState<string>();
  const { saved, target, percent, savedAmount, targetAmount } = planProgress(
    plan.days,
    plan.actions,
    planTariff(bill, plan.forecastKwh),
  );
  const today = useVietnamDay(asOf);
  const afterEnd = vnDayKey(Date.parse(plan.endOn) + DAY_MS);
  const stoppedOn = record?.stoppedAt ? vnDayKey(record.stoppedAt) : afterEnd;
  const until = [today, afterEnd, stoppedOn].sort()[0];
  const deviceIds = [
    ...new Set(
      plan.actions.flatMap(({ deviceId, baseline }) =>
        deviceId &&
        baseline !== null &&
        plan.startOn < until &&
        !plan.days.some((point) => point.devices[deviceId] && point.date < until)
          ? [deviceId]
          : [],
      ),
    ),
  ];
  const details = useQueries({
    queries: asOf !== undefined ? [] : deviceIds.map(deviceQuery),
  });
  const duration = Math.max(
    1,
    Math.round((Date.parse(plan.endOn) - Date.parse(plan.startOn)) / DAY_MS) + 1,
  );
  const day = Math.max(
    1,
    Math.min(
      duration,
      duration - Math.round((Date.parse(plan.endOn) - Date.parse(today)) / DAY_MS),
    ),
  );
  const outcome = verdict(saved, plan.sigma, plan.days.length);
  const completed = record
    ? outcomeOf({
        start_on: record.startOn,
        end_on: record.endOn,
        stopped_at: record.stoppedAt,
        days: record.days,
        sigma: record.sigma,
      })
    : null;
  const number = (value: number) => formatNumber(value, locale, { maximumFractionDigits: 1 });
  const kwh = (value: number) => t('plan.kwh', { kwh: number(value) });
  const actualDays = plan.days.length;
  const targetPerDay = target / duration;
  const allowed = actualDays
    ? Math.max(
        0,
        plan.days.reduce((sum, data) => sum + data.expected, 0) / actualDays - targetPerDay,
      )
    : 0;
  const series = plan.days;
  const weeks = planWeeklyOutcomes(plan.days, plan.startOn, plan.sigma);
  const deviceSeries = deviceId ? plan.days.map((point) => point.devices[deviceId] ?? null) : [];

  return (
    <>
      <Card>
        <View className="flex-row flex-wrap items-center justify-between gap-2">
          <Text size="sm" className="text-muted-foreground">
            {record
              ? t('plan.result')
              : today > plan.endOn
                ? t('plan.ended')
                : t('plan.dayOf', { day, total: duration })}
          </Text>
          <PlanVerdict result={outcome} />
        </View>
        <Text size="3xl" bold className="tabular-nums">
          {savedAmount !== undefined && targetAmount !== undefined
            ? t('plan.savedMoneyOf', {
                saved: formatCurrency(savedAmount, locale, 'VND'),
                target: formatCurrency(targetAmount, locale, 'VND'),
              })
            : t('plan.savedOf', { saved: number(saved), target: number(target) })}
        </Text>
        {savedAmount !== undefined ? (
          <Text size="sm" className="text-muted-foreground">
            {t('plan.savedOf', { saved: number(saved), target: number(target) })}
          </Text>
        ) : null}
        {completed ? (
          <Text size="sm" className="text-muted-foreground">
            {completed.whole
              ? t('plan.fullCycle')
              : t('plan.stoppedAfter', { count: completed.ranDays })}
            {' · '}
            {t('plan.measuredDays', { count: actualDays, total: duration })}
          </Text>
        ) : null}
        <Progress value={percent} accessibilityLabel={t('plan.progress')}>
          <ProgressFilledTrack />
        </Progress>
      </Card>
      <SegmentedControl
        value={view}
        onChange={setView}
        options={[
          { value: 'day', label: t('plan.byDay') },
          { value: 'week', label: t('plan.byWeek') },
          { value: 'actions', label: t('plan.byAction') },
        ]}
      />
      {view === 'week' ? (
        weeks.length > 0 ? (
          <ListGroup>
            {weeks.map(({ week, saved, band, outcome }) => (
              <ListRow
                key={week}
                title={t('plan.weekResult', { week, kwh: number(saved) })}
                subtitle={band === null ? undefined : t('plan.weekNoise', { kwh: number(band) })}
                value={<PlanVerdict result={outcome} />}
              />
            ))}
          </ListGroup>
        ) : (
          <EmptyState title={t('plan.firstDay')} />
        )
      ) : view === 'actions' ? null : series.length ? (
        <Card>
          <Text bold>{t('plan.usage')}</Text>
          <BarChart
            variant="actual"
            target={allowed}
            accessibilityLabel={t('plan.usageSummary', {
              target: kwh(allowed),
              view: t(view === 'day' ? 'plan.byDay' : 'plan.byWeek'),
            })}
            bars={series.map(({ date, actual }, index) => ({
              key: date,
              value: actual,
              label:
                index === 0 || index === series.length - 1
                  ? formatVnDayLabel(date, locale)
                  : undefined,
            }))}
          />
          <Text size="sm" className="text-muted-foreground">
            {t('plan.targetUsage', { target: kwh(allowed) })}
          </Text>
        </Card>
      ) : (
        <EmptyState title={t(plan.modelVersion === 'none' ? 'plan.noModel' : 'plan.firstDay')} />
      )}
      <ListGroup>
        {plan.actions.map((action, index) => {
          const detail = action.deviceId ? details[deviceIds.indexOf(action.deviceId)]?.data : null;
          const vs = action.deviceId
            ? deviceVs(
                plan.days,
                action.deviceId,
                detail?.days ?? [],
                action.baseline,
                plan.startOn,
                until,
              )
            : null;
          const comparison = vs
            ? t('plan.actionComparison', { before: number(vs.before), now: number(vs.now) })
            : action.deviceId === null && action.baseline !== null && standbyW != null
              ? t('plan.standbyComparison', {
                  before: number(action.baseline),
                  now: number(standbyW),
                })
              : null;
          const canCompare = vs?.weather === true;
          return (
            <ListRow
              key={`${action.deviceId ?? ''}.${action.key}.${index}`}
              title={
                action.key === 'always_on'
                  ? t('plan.standby')
                  : (labels?.get(`${action.deviceId}.${action.key}`) ?? action.label)
              }
              subtitle={comparison ?? kwh(action.kwh)}
              value={
                <Text size="xs" className="text-muted-foreground">
                  {t(
                    vs
                      ? vs.weather
                        ? 'plan.weatherBasis'
                        : 'plan.deviceBasis'
                      : comparison
                        ? 'plan.standbyBasis'
                        : 'plan.unmeasured',
                  )}
                </Text>
              }
              onPress={
                canCompare
                  ? () => {
                      setDeviceId(action.deviceId ?? undefined);
                      setView('actions');
                    }
                  : undefined
              }
            />
          );
        })}
      </ListGroup>
      {view === 'actions' && deviceSeries.some((point) => point !== null) ? (
        <Card>
          <Text bold>{t('plan.deviceUsage')}</Text>
          <LineChart
            series={deviceSeries.map((point) => point?.actual ?? null)}
            comparison={{
              values: deviceSeries.map((point) => point?.expected ?? null),
              style: 'dashed',
            }}
            xLabels={[
              formatVnDayLabel(plan.days[0].date, locale),
              formatVnDayLabel(plan.days[plan.days.length - 1].date, locale),
            ]}
            formatY={kwh}
            accessibilityLabel={t('plan.deviceUsage')}
          />
        </Card>
      ) : null}
    </>
  );
}
