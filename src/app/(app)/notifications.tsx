import { useLocalSearchParams } from 'expo-router';

import { NotificationsScreen } from '@/screens/notifications/notifications-screen';

export default function NotificationsRoute() {
  const { notificationId } = useLocalSearchParams<{ notificationId?: string }>();
  return (
    <NotificationsScreen
      initialExpandedId={typeof notificationId === 'string' ? notificationId : undefined}
    />
  );
}
