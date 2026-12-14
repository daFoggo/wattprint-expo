import { useLocalSearchParams } from 'expo-router';

import { DeviceRunsScreen } from '@/screens/devices/device-runs-screen';

export default function DeviceRunsRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const deviceId = Array.isArray(id) ? (id[0] ?? '') : (id ?? '');
  return <DeviceRunsScreen deviceId={deviceId} />;
}
