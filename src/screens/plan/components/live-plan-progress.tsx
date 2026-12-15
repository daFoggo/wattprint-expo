import { useQueries } from '@tanstack/react-query';
import type { ComponentProps } from 'react';

import { deviceQuery } from '@/features/devices/queries';
import { planDeviceWindow } from '@/features/plan/presentation';
import { useVietnamDay } from '@/hooks/use-vietnam-day';

import { PlanProgress, type PlanProgressMode } from './plan-progress';

export function LivePlanProgress(
  props: Exclude<PlanProgressMode, { mode: 'preview' }> &
    Pick<ComponentProps<typeof PlanProgress>, 'bill' | 'labels' | 'standbyW'>,
) {
  const today = useVietnamDay();
  const plan = props.mode === 'completed' ? props.record : props.plan;
  const { deviceIds } = planDeviceWindow(
    plan,
    today,
    props.mode === 'completed' ? props.record.stoppedAt : undefined,
  );
  const details = useQueries({ queries: deviceIds.map(deviceQuery) });
  const deviceDaysById = new Map(
    deviceIds.map((id, index) => [id, details[index].data?.days ?? []]),
  );
  return <PlanProgress {...props} today={today} deviceDaysById={deviceDaysById} />;
}
