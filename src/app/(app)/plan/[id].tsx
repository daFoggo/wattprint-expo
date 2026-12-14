import { useLocalSearchParams } from 'expo-router';

import { PlanDetail } from '@/screens/plan/plan-history-screen';

export default function PlanDetailRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  return <PlanDetail id={(Array.isArray(id) ? id[0] : id) ?? ''} />;
}
