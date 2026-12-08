import { useQuery } from '@tanstack/react-query';
import { Stack, useSegments } from 'expo-router';

import { SnackbarHost } from '@/components/snackbar';
import { homeQuery } from '@/features/household/queries';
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
      <SnackbarHost aboveTabBar={(segments as string[]).includes('(tabs)')} />
    </>
  );
}
