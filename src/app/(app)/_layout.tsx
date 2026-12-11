import { useQuery } from '@tanstack/react-query';
import { Stack, useSegments } from 'expo-router';

import { SnackbarHost } from '@/components/snackbar';
import { homeQuery } from '@/features/household/queries';
import { PushNotifications } from '@/screens/app-header/push-notifications';
import { NoHome } from '@/screens/no-home';

export const unstable_settings = { anchor: '(tabs)' };

export default function AppLayout() {
  const segments = useSegments();
  const home = useQuery(homeQuery());

  if (home.data === null) {
    return (
      <>
        <NoHome />
        <SnackbarHost />
      </>
    );
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      <PushNotifications />
      <SnackbarHost aboveTabBar={(segments as string[]).includes('(tabs)')} />
    </>
  );
}
