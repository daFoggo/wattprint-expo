import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import {
  DEFAULT_ACTION_IDENTIFIER,
  addNotificationResponseReceivedListener,
  addPushTokenListener,
  getDevicePushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationHandler,
  type DevicePushToken,
  type NotificationResponse,
} from 'expo-notifications';
import { router } from 'expo-router';
import { Platform } from 'react-native';

import { profileKeys } from '@/features/profile/queries';
import { i18n } from '@/i18n';
import { apiClient, pushDevice } from '@/lib/auth/session';
import { storage } from '@/lib/storage';
import { useAuthStore } from '@/stores/auth-store';
import { usePreferencesStore } from '@/stores/preferences-store';
import { usePushPromptStore } from '@/stores/push-prompt-store';
import { useSnackbarStore } from '@/stores/snackbar-store';
import { createTestQueryClient, renderWithProviders } from '@/test/render';
import { PushNotifications } from '@/screens/layout/push-notifications';

jest.mock('expo-router', () => ({ router: { navigate: jest.fn() } }));
jest.mock('@/lib/auth/session', () => ({
  apiClient: { request: jest.fn() },
  pushDevice: { sync: jest.fn(() => Promise.resolve()) },
}));

const originalOs = Platform.OS;
const originalVersion = Platform.Version;

function makeClient(user: { id: string; email: string; fullName: string | null }) {
  const client = createTestQueryClient({ staleTime: Infinity });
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
      fullName: 'Owner',
      isActive: true,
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
  const client = makeClient({ id: 'u1', email: 'owner@example.com', fullName: 'Owner' });

  await renderWithProviders(<PushNotifications />, client);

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
      fullName: null,
      isActive: true,
      roles: [],
    },
  });
  usePushPromptStore.getState().request();
  const client = makeClient({ id: 'g1', email: 'demo@guest.wattprint.local', fullName: null });

  await renderWithProviders(<PushNotifications />, client);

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
  const client = makeClient({ id: 'u1', email: 'owner@example.com', fullName: 'Owner' });

  await renderWithProviders(<PushNotifications />, client);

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
  const client = makeClient({ id: 'u1', email: 'owner@example.com', fullName: 'Owner' });

  await renderWithProviders(<PushNotifications />, client);

  expect(await screen.findByText('Báo lên máy khi chạm mức?')).toBeOnTheScreen();
  expect(requestPermissionsAsync).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByRole('button', { name: 'Bật thông báo' }));

  await waitFor(() => expect(requestPermissionsAsync).toHaveBeenCalledTimes(1));
  expect(usePreferencesStore.getState().watchPushPrompt).toBe('answered');
  expect(usePushPromptStore.getState().pending).toBe(false);
});

it('opens the wappi conversation when a wappi push notification is tapped', async () => {
  jest.mocked(apiClient.request).mockResolvedValueOnce(undefined);
  jest.mocked(getPermissionsAsync).mockResolvedValue({
    status: 'granted',
    granted: true,
    canAskAgain: true,
    expires: 'never',
  } as Awaited<ReturnType<typeof getPermissionsAsync>>);
  const client = makeClient({ id: 'u1', email: 'owner@example.com', fullName: 'Owner' });

  await renderWithProviders(<PushNotifications />, client);

  const onTap = jest.mocked(addNotificationResponseReceivedListener).mock.calls[0]?.[0];
  const notificationId = '2d04044a-24e0-4c66-a2ef-8ba865680343';
  const conversationId = '4f26266c-4602-4e88-a401-0dc087802565';
  const response: NotificationResponse = {
    actionIdentifier: DEFAULT_ACTION_IDENTIFIER,
    notification: {
      date: Date.now(),
      request: {
        identifier: 'fcm-wappi-tap',
        content: {
          title: 'Wappi',
          subtitle: null,
          body: 'Prepared a plan',
          data: {
            notification_id: notificationId,
            target: 'wappi',
            conversation_id: conversationId,
          },
          categoryIdentifier: null,
          sound: null,
          threadIdentifier: null,
          image: null,
        },
        trigger: { type: 'push' },
      },
    },
  };
  onTap?.(response);

  await waitFor(() =>
    expect(router.navigate).toHaveBeenCalledWith({
      pathname: '/wappi',
      params: { conversationId },
    }),
  );
});
