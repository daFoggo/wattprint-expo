import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BarChart } from '@/components/bar-chart';
import { LineChart } from '@/components/line-chart';
import { ListGroup, ListRow } from '@/components/list-group';
import { SegmentedControl } from '@/components/segmented-control';
import { EmptyState } from '@/components/states/empty-state';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Progress, ProgressFilledTrack } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { verdict } from '@/features/plan/math';
import { actionResult, DAY, planProgress, planUsage } from '@/features/plan/presentation';
import type { Plan } from '@/features/plan/schemas';
import { formatNumber, formatVnDayLabel, vnDayKey } from '@/lib/format';

export function PlanVerdict({ result }: { result: ReturnType<typeof verdict> }) {
  const { t } = useTranslation();
  return (
    <Badge variant={result === 'saving' ? 'success' : result === 'more' ? 'warning' : 'secondary'}>
      <BadgeText>{t(`plan.verdict.${result}`)}</BadgeText>
    </Badge>
  );
}

export function PlanProgress({
  plan,
  readOnly,
  asOf,
}: {
  plan: Plan;
  readOnly?: boolean;
  asOf?: number;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const [view, setView] = useState<'day' | 'week' | 'actions'>('day');
  const [deviceId, setDeviceId] = useState<string>();
  const { saved, target, percent } = planProgress(plan.days, plan.actions);
  const [mountedAt] = useState(() => asOf ?? Date.now());
  const today = vnDayKey(mountedAt);
  const duration = Math.max(
    1,
    Math.round((Date.parse(plan.endOn) - Date.parse(plan.startOn)) / DAY) + 1,
  );
  const day = Math.max(
    1,
    Math.min(duration, duration - Math.round((Date.parse(plan.endOn) - Date.parse(today)) / DAY)),
  );
  const outcome = verdict(saved, plan.sigma, plan.days.length);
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
  const series = view === 'actions' ? [] : planUsage(plan.days, plan.startOn, view);
  const deviceSeries = deviceId ? plan.days.map((point) => point.devices[deviceId] ?? null) : [];

  return (
    <>
      <Card>
        <View className="flex-row flex-wrap items-center justify-between gap-2">
          <Text size="sm" className="text-muted-foreground">
            {readOnly
              ? t('plan.result')
              : today > plan.endOn
                ? t('plan.ended')
                : t('plan.dayOf', { day, total: duration })}
          </Text>
          <PlanVerdict result={outcome} />
        </View>
        <Text size="3xl" bold className="tabular-nums">
          {t('plan.savedOf', { saved: number(saved), target: number(target) })}
        </Text>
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
      {view === 'actions' ? null : series.length ? (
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
          const { met, measured } = actionResult(plan.days, action.deviceId, action.kwh / duration);
          const canCompare = action.deviceId !== null && measured > 0;
          return (
            <ListRow
              key={`${action.deviceId ?? ''}.${action.key}.${index}`}
              title={action.label}
              subtitle={kwh(action.kwh)}
              value={
                <Badge
                  variant={measured === 0 ? 'secondary' : met === measured ? 'success' : 'warning'}
                >
                  <BadgeText>
                    {measured ? t('plan.daysMet', { met, measured }) : t('plan.unmeasured')}
                  </BadgeText>
                </Badge>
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
