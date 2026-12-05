import { Stack } from 'expo-router';

export const unstable_settings = { anchor: '(tabs)' };

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="alerts/new" options={{ presentation: 'formSheet' }} />
      <Stack.Screen name="settings/privacy-log" options={{ presentation: 'formSheet' }} />
    </Stack>
  );
}
