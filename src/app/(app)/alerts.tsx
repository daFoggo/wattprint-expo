import { useLocalSearchParams } from 'expo-router';

import { firstParam } from '@/lib/route-params';
import { AlertsScreen } from '@/screens/alerts/alerts-screen';

export default function AlertsRoute() {
  const { watch } = useLocalSearchParams<{ watch?: string | string[] }>();
  const linkedWatch = firstParam(watch);
  return <AlertsScreen key={linkedWatch} linkedWatch={linkedWatch} />;
}
