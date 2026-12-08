import { Stack } from 'expo-router';

import { SnackbarHost } from '@/components/snackbar';

export default function AuthLayout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      <SnackbarHost />
    </>
  );
}
