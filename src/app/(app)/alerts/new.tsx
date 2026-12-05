import { useLocalSearchParams } from 'expo-router';

import { NewAlert } from '@/screens/alerts/new';

export default function NewAlertRoute() {
  const { device } = useLocalSearchParams<{ device?: string }>();
  return <NewAlert device={device} />;
}
