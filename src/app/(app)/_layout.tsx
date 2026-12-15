import { Stack, useSegments } from 'expo-router';

import { NoHomeScreen } from '@/screens/no-home/no-home-screen';
import { HomeGate } from '@/screens/layout/home-gate';
import { PushNotifications } from '@/screens/layout/push-notifications';

export const unstable_settings = { anchor: '(tabs)' };

export default function AppLayout() {
  const segments = useSegments();
  return (
    <HomeGate noHome={<NoHomeScreen />} aboveTabBar={(segments as string[]).includes('(tabs)')}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="add-watch" options={{ presentation: 'modal' }} />
      </Stack>
      <PushNotifications />
    </HomeGate>
  );
}
