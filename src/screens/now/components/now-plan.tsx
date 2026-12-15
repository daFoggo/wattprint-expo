import { useQuery } from '@tanstack/react-query';

import { billForecastQuery } from '@/features/billing/queries';
import type { RunningBill } from '@/features/billing/schemas';
import { planQuery } from '@/features/plan/queries';

import { PlanCard } from './plan-card';

/** The plan is an extra like the weather: shown once loaded, never an error on Now. */
export function NowPlan({ homeId, bill }: { homeId: string; bill?: RunningBill | null }) {
  const enabled = Boolean(homeId);
  const plan = useQuery({ ...planQuery(homeId), enabled });
  // Only the offer to start a plan needs the forecast.
  const forecast = useQuery({ ...billForecastQuery(), enabled: enabled && plan.data === null });
  if (plan.data === undefined) return null;
  return <PlanCard plan={plan.data} bill={bill} forecast={forecast.data} />;
}
