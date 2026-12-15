import '../global.css';
import '@/i18n';

import { QueryClientProvider } from '@tanstack/react-query';
import { SplashScreen, Stack, ThemeProvider, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { Uniwind } from 'uniwind';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { useAppStateFocus } from '@/hooks/use-app-state-focus';
import { useNavTheme } from '@/hooks/use-nav-theme';
import { useSessionGate } from '@/hooks/use-session-gate';
import { initOnlineManager } from '@/lib/online-manager';
import { queryClient } from '@/lib/query-client';
import { RouteErrorScreen } from '@/screens/route-error/route-error-screen';
import { usePreferencesStore } from '@/stores/preferences-store';

// Apply the stored theme before the first render so the first frame is not the wrong theme.
Uniwind.setTheme(usePreferencesStore.getState().theme);

// Make TanStack Query follow the device connectivity (pause offline, resume on reconnect).
initOnlineManager();

// Keep the splash up until the stored session is known, so the user never sees a sign-in flash.
void SplashScreen.preventAutoHideAsync();

export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <RouteErrorScreen {...props} />;
}

export default function RootLayout() {
  const theme = usePreferencesStore((s) => s.theme);
  const navTheme = useNavTheme();
  const { ready, signedIn } = useSessionGate();
  useAppStateFocus();

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  return (
    // Query sits above Gluestack: sheets render in its overlay portal and their hooks need the client.
    <QueryClientProvider client={queryClient}>
      <GluestackUIProvider mode={theme}>
        <StatusBar style="auto" />
        {/* Wappi's chat list and composer follow the keyboard frame by frame through this. */}
        <KeyboardProvider>
          <ThemeProvider value={navTheme}>
            {ready ? (
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Protected guard={signedIn}>
                  <Stack.Screen name="(app)" />
                </Stack.Protected>
                <Stack.Protected guard={!signedIn}>
                  <Stack.Screen name="(auth)" />
                </Stack.Protected>
              </Stack>
            ) : null}
          </ThemeProvider>
        </KeyboardProvider>
      </GluestackUIProvider>
    </QueryClientProvider>
  );
}
