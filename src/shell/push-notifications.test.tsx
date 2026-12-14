import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import {
  addPushTokenListener,
  getDevicePushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationHandler,
  type DevicePushToken,
} from 'expo-notifications';
import { Platform } from 'react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { profileKeys } from '@/features/profile/queries';
import { i18n } from '@/i18n';
import { pushDevice } from '@/lib/auth/session';
import { storage } from '@/lib/storage';
import { useAuthStore } from '@/stores/auth-store';
import { usePreferencesStore } from '@/stores/preferences-store';
import { usePushPromptStore } from '@/stores/push-prompt-store';
import { useSnackbarStore } from '@/stores/snackbar-store';

import { PushNotifications } from './push-notifications';

jest.mock('expo-router', () => ({ router: { navigate: jest.fn() } }));
jest.mock('@/lib/auth/session', () => ({
  apiClient: { request: jest.fn() },
  pushDevice: { sync: jest.fn(() => Promise.resolve()) },
}));

const originalOs = Platform.OS;
const originalVersion = Platform.Version;

function makeClient(user: { id: string; email: string; full_name: string | null }) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  client.setQueryData(profileKeys.me, user);
  return client;
}

beforeEach(async () => {
  jest.clearAllMocks();
  storage.clearAll();
  useSnackbarStore.getState().hide();
  usePushPromptStore.getState().reset();
  usePreferencesStore.setState({
    theme: 'system',
    language: 'vi',
    watchPushPrompt: undefined,
  });
  await i18n.changeLanguage('vi');
  Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
  Object.defineProperty(Platform, 'Version', { value: 33, configurable: true });
  useAuthStore.setState({
    status: 'signedIn',
    user: {
      id: 'u1',
      email: 'owner@example.com',
      full_name: 'Owner',
      is_active: true,
      roles: ['user'],
    },
  });
});

afterEach(() => {
  useSnackbarStore.getState().hide();
  Object.defineProperty(Platform, 'OS', { value: originalOs, configurable: true });
  Object.defineProperty(Platform, 'Version', { value: originalVersion, configurable: true });
});

it('registers on sign-in when granted and re-syncs when Android rotates the FCM token', async () => {
  Object.defineProperty(Platform, 'Version', { value: 32, configurable: true });
  jest.mocked(getPermissionsAsync).mockResolvedValue({
    status: 'granted',
    granted: true,
    canAskAgain: true,
    expires: 'never',
  } as Awaited<ReturnType<typeof getPermissionsAsync>>);
  jest.mocked(getDevicePushTokenAsync).mockResolvedValue({ type: 'android', data: 'fcm-1' });
  const client = makeClient({ id: 'u1', email: 'owner@example.com', full_name: 'Owner' });

  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <PushNotifications />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );

  await waitFor(() => expect(pushDevice.sync).toHaveBeenCalledTimes(1));
  expect(setNotificationHandler).toHaveBeenCalledWith(
    expect.objectContaining({ handleNotification: expect.any(Function) }),
  );

  const tokenListener = jest.mocked(addPushTokenListener).mock.calls[0]?.[0];
  const rotated: DevicePushToken = { type: 'android', data: 'fcm-2' };
  tokenListener?.(rotated);
  expect(pushDevice.sync).toHaveBeenLastCalledWith(expect.any(Function), rotated);
});

it('never asks, registers or shows the watch prompt for a demo guest', async () => {
  useAuthStore.setState({
    status: 'signedIn',
    user: {
      id: 'g1',
      email: 'demo@guest.wattprint.local',
      full_name: null,
      is_active: true,
      roles: [],
    },
  });
  usePushPromptStore.getState().request();
  const client = makeClient({ id: 'g1', email: 'demo@guest.wattprint.local', full_name: null });

  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <PushNotifications />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );

  await waitFor(() => expect(usePushPromptStore.getState().pending).toBe(false));
  expect(getPermissionsAsync).not.toHaveBeenCalled();
  expect(pushDevice.sync).not.toHaveBeenCalled();
  expect(screen.queryByText(i18n.t('notifications.push.watchTitle'))).toBeNull();
});

it('shows the watch permission sheet and postpones for 30 days on "Để sau"', async () => {
  jest.mocked(getPermissionsAsync).mockResolvedValue({
    status: 'undetermined',
    granted: false,
    canAskAgain: true,
    expires: 'never',
  } as Awaited<ReturnType<typeof getPermissionsAsync>>);
  usePushPromptStore.getState().request();
  const client = makeClient({ id: 'u1', email: 'owner@example.com', full_name: 'Owner' });

  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <PushNotifications />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );

  expect(await screen.findByText('Báo lên máy khi chạm mức?')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Để sau' }));

  expect(typeof usePreferencesStore.getState().watchPushPrompt).toBe('number');
  expect(usePushPromptStore.getState().pending).toBe(false);
  expect(requestPermissionsAsync).not.toHaveBeenCalled();
});

it('calls Android permission dialog only after pressing "Bật thông báo" in the watch sheet', async () => {
  jest.mocked(getPermissionsAsync).mockResolvedValue({
    status: 'undetermined',
    granted: false,
    canAskAgain: true,
    expires: 'never',
  } as Awaited<ReturnType<typeof getPermissionsAsync>>);
  jest.mocked(requestPermissionsAsync).mockResolvedValue({
    status: 'granted',
    granted: true,
    canAskAgain: true,
    expires: 'never',
  } as Awaited<ReturnType<typeof requestPermissionsAsync>>);
  usePushPromptStore.getState().request();
  const client = makeClient({ id: 'u1', email: 'owner@example.com', full_name: 'Owner' });

  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <PushNotifications />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );

  expect(await screen.findByText('Báo lên máy khi chạm mức?')).toBeOnTheScreen();
  expect(requestPermissionsAsync).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByRole('button', { name: 'Bật thông báo' }));

  await waitFor(() => expect(requestPermissionsAsync).toHaveBeenCalledTimes(1));
  expect(usePreferencesStore.getState().watchPushPrompt).toBe('answered');
  expect(usePushPromptStore.getState().pending).toBe(false);
});
