import { useLocalSearchParams } from 'expo-router';

import { firstParam } from '@/lib/route-params';
import { AddWatchScreen } from '@/screens/alerts/add-watch-screen';

export default function AddWatchRoute() {
  const { deviceId } = useLocalSearchParams<{ deviceId?: string | string[] }>();
  const id = firstParam(deviceId);
  return <AddWatchScreen key={id} deviceId={id} />;
}
