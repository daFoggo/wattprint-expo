import { useLocalSearchParams } from 'expo-router';

import { firstParam } from '@/lib/route-params';

import { DeviceDetailScreen } from '@/screens/devices/device-detail-screen';

export default function DeviceDetailRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const deviceId = firstParam(id) ?? '';
  return <DeviceDetailScreen deviceId={deviceId} />;
}
