import { useLocalSearchParams } from 'expo-router';

import { firstParam } from '@/lib/route-params';

import { DeviceRunsScreen } from '@/screens/devices/device-runs-screen';

export default function DeviceRunsRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const deviceId = firstParam(id) ?? '';
  return <DeviceRunsScreen deviceId={deviceId} />;
}
