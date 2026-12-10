import { useLocalSearchParams } from 'expo-router';

import { NewPlan } from '@/screens/plan/new';

export default function NewPlanRoute() {
  const { add } = useLocalSearchParams<{ add?: string | string[] }>();
  return <NewPlan add={Array.isArray(add) ? add : add ? [add] : []} />;
}
