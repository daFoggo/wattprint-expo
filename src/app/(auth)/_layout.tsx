import { Stack } from 'expo-router';

import { SnackbarHost } from '@/components/layout/snackbar';

export default function AuthLayout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      <SnackbarHost />
    </>
  );
}
