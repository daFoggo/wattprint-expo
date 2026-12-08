import { Stack, useSegments } from 'expo-router';

import { SnackbarHost } from '@/components/snackbar';

export const unstable_settings = { anchor: '(tabs)' };

export default function AppLayout() {
  const segments = useSegments();
  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      <SnackbarHost aboveTabBar={(segments as string[]).includes('(tabs)')} />
    </>
  );
}
