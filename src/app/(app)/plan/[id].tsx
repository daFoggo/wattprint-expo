import { useLocalSearchParams } from 'expo-router';

import { PlanRecord } from '@/screens/plan/record';

export default function PlanRecordRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PlanRecord id={id} />;
}
