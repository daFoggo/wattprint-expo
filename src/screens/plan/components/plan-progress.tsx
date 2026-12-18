import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PlanVerdict } from '@/features/plan/components/plan-verdict';
import type { DeviceDay } from '@/features/devices/schemas';
import {
  planActionComparisons,
  planAwayBands,
  planDeviceSeries,
  planMetrics,
} from '@/features/plan/presentation';
import { BarChart } from '@/components/charts/bar-chart';
import { LineChart } from '@/components/charts/line-chart';
import { ActionRow, InfoRow, ListGroup } from '@/components/shared/list-group';
import { SegmentedControl } from '@/components/shared/segmented-control';
import { EmptyState } from '@/components/states/empty-state';
import { Card } from '@/components/ui/card';
import { Progress, ProgressFilledTrack } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import type { Plan, PlanRecord } from '@/features/plan/schemas';
import { formatCurrency, formatNumber, formatVnDayLabel } from '@/lib/format';
import type { RunningBill } from '@/features/billing/schemas';
import { useLocale } from '@/i18n/use-locale';

export type PlanProgressMode =
  | { mode: 'active'; plan: Plan }
  | { mode: 'completed'; record: PlanRecord }
  | { mode: 'preview'; plan: Plan };

export function PlanProgress(
  props: PlanProgressMode & {
    today: string;
    bill?: RunningBill | null;
    labels?: ReadonlyMap<string, string>;
    standbyW?: number | null;
    deviceDaysById?: ReadonlyMap<string, DeviceDay[]>;
  },
) {
  const { today, bill, labels, standbyW, deviceDaysById } = props;
  const plan = props.mode === 'completed' ? props.record : props.plan;
  const record = props.mode === 'completed' ? props.record : undefined;
  const { t } = useTranslation();
  const locale = useLocale();
  const [view, setView] = useState<'day' | 'week' | 'actions'>('day');
  const [deviceId, setDeviceId] = useState<string>();
  const {
    saved,
    target,
    percent,
    savedAmount,
    targetAmount,
    until,
    duration,
    day,
    outcome,
    completed,
    actualDays,
    allowed,
    weeks,
  } = planMetrics(plan, record, today, bill);
  const number = (value: number) => formatNumber(value, locale, { maximumFractionDigits: 1 });
  const kwh = (value: number) => t('plan.kwh', { kwh: number(value) });
  const series = plan.days;
  const awayBands = planAwayBands(series, t('plan.away'));
  const deviceSeries = planDeviceSeries(plan, deviceId);
  const actions = planActionComparisons(plan, until, deviceDaysById);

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
              <InfoRow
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
            rangeBands={awayBands}
            accessibilityLabel={t('plan.usageSummary', {
              target: kwh(allowed),
              view: t(view === 'day' ? 'plan.byDay' : 'plan.byWeek'),
            })}
            bars={series.map(({ date, actual, away }, index) => ({
              key: date,
              value: actual,
              muted: Boolean(away),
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
        {actions.map(({ action, vs }, index) => {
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
            <ActionRow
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
            rangeBands={awayBands}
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
