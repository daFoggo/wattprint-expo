import { useLocalSearchParams } from 'expo-router';

import { DeviceDetailScreen } from '@/screens/devices/device-detail-screen';

export default function DeviceDetailRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const deviceId = Array.isArray(id) ? (id[0] ?? '') : (id ?? '');
  return <DeviceDetailScreen deviceId={deviceId} />;
}
