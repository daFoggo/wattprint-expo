import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react-native';

import AppLayout from '@/app/(app)/_layout';
import { fetchCurrentHome } from '@/features/household/api';
import { home } from '@/test/fixtures/household';
import { homeQuery } from '@/features/household/queries';

const mockSnackbarMounted = jest.fn();

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
jest.mock('@/features/household/api', () => ({ fetchCurrentHome: jest.fn() }));
jest.mock('expo-router', () => {
  const { View } = jest.requireActual('react-native');
  return { Stack: () => <View testID="stack" />, useSegments: () => ['(app)', '(tabs)'] };
});
jest.mock('@/screens/layout/push-notifications', () => ({ PushNotifications: () => null }));
jest.mock('@/screens/no-home/no-home-screen', () => {
  const { View } = jest.requireActual('react-native');
  return { NoHomeScreen: () => <View testID="no-home" /> };
});
jest.mock('@/screens/layout/snackbar-host', () => {
  const { useEffect } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return {
    SnackbarHost: ({ aboveTabBar = false }: { aboveTabBar?: boolean }) => {
      useEffect(() => mockSnackbarMounted(), []);
      return <View testID={aboveTabBar ? 'snackbar-above-tabs' : 'snackbar-bottom'} />;
    },
  };
});

test('the snackbar host stays mounted when the user gets a home', async () => {
  jest.mocked(fetchCurrentHome).mockResolvedValue(null);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity, staleTime: Infinity } },
  });
  client.setQueryData(homeQuery().queryKey, null);
  await render(
    <QueryClientProvider client={client}>
      <AppLayout />
    </QueryClientProvider>,
  );
  expect(screen.getByTestId('no-home')).toBeOnTheScreen();
  expect(screen.getByTestId('snackbar-bottom')).toBeOnTheScreen();

  await act(async () => {
    client.setQueryData(homeQuery().queryKey, home);
  });

  expect(await screen.findByTestId('stack')).toBeOnTheScreen();
  expect(screen.getByTestId('snackbar-above-tabs')).toBeOnTheScreen();
  expect(mockSnackbarMounted).toHaveBeenCalledTimes(1);
});
