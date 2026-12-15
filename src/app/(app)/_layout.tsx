import { useQuery } from '@tanstack/react-query';
import { Stack, useSegments } from 'expo-router';

import { SnackbarHost } from '@/components/layout/snackbar';
import { homeQuery } from '@/features/household/queries';
import { PushNotifications } from '@/shell/push-notifications';
import { NoHomeScreen as NoHome } from '@/screens/no-home/no-home-screen';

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
