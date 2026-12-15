import { useLocalSearchParams } from 'expo-router';

import { NewPlanScreen as NewPlan } from '@/screens/plan/new-plan-screen';

export default function NewPlanRoute() {
  const { add } = useLocalSearchParams<{ add?: string | string[] }>();
  return <NewPlan add={Array.isArray(add) ? add : add ? [add] : []} />;
}
