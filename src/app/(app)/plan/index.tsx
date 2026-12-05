import { useLocalSearchParams } from 'expo-router';

import { Plan } from '@/screens/plan';

export default function PlanRoute() {
  const { pick } = useLocalSearchParams<{ pick?: string }>();
  return <Plan pick={pick} />;
}
