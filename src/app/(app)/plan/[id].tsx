import { useLocalSearchParams } from 'expo-router';

import { firstParam } from '@/lib/route-params';

import { PlanDetailScreen as PlanDetail } from '@/screens/plan/plan-detail-screen';

export default function PlanDetailRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  return <PlanDetail id={firstParam(id) ?? ''} />;
}
