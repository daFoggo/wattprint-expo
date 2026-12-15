import { Stack } from 'expo-router';

import { SnackbarHost } from '@/screens/layout/snackbar-host';

export default function AuthLayout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      <SnackbarHost />
    </>
  );
}
