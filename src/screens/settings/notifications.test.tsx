import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { getPermissionsAsync, requestPermissionsAsync } from 'expo-notifications';
import { Linking, Platform } from 'react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import {
  fetchNotificationPreferences,
  patchNotificationPreferences,
} from '@/features/notifications/api';
import { fetchConsents, putConsent } from '@/features/privacy/api';
import { fetchMe } from '@/features/profile/api';
import '@/i18n';
import { useAuthStore } from '@/stores/auth-store';
import { useSnackbarStore } from '@/stores/snackbar-store';

import { NotificationsSettingsScreen } from './notifications-screen';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn() }),
}));

jest.mock('@/features/notifications/api', () => ({
  fetchNotificationPreferences: jest.fn(),
  patchNotificationPreferences: jest.fn(),
}));

jest.mock('@/features/profile/api', () => ({ fetchMe: jest.fn() }));

jest.mock('@/features/privacy/api', () => ({
  fetchConsents: jest.fn(),
  putConsent: jest.fn(),
}));

jest.mock('@/features/privacy/export', () => ({
  exportMyData: jest.fn(),
}));

const fetchMeMock = fetchMe as jest.Mock;
const fetchPrefsMock = fetchNotificationPreferences as jest.Mock;
const patchPrefsMock = patchNotificationPreferences as jest.Mock;
const fetchConsentsMock = fetchConsents as jest.Mock;
const putConsentMock = putConsent as jest.Mock;

async function renderScreen() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  await render(
    <QueryClientProvider client={client}>
      <GluestackUIProvider>
        <NotificationsSettingsScreen />
      </GluestackUIProvider>
    </QueryClientProvider>,
  );
  return client;
}

afterEach(() => useSnackbarStore.getState().hide());

beforeEach(() => {
  jest.clearAllMocks();
  useSnackbarStore.getState().hide();
  useAuthStore.getState().setSignedIn({
    id: 'u1',
    email: 'owner@example.com',
    full_name: 'Trần Đình',
    is_active: true,
    roles: [],
  });
  fetchMeMock.mockRejectedValue(new Error('offline'));
  fetchConsentsMock.mockResolvedValue([
    { purpose: 'wappi', granted: true },
    { purpose: 'voice', granted: false },
    { purpose: 'email', granted: true },
  ]);
  putConsentMock.mockResolvedValue({ purpose: 'email', granted: false });
});

test('shows loading state while preferences are pending', async () => {
  fetchPrefsMock.mockImplementation(() => new Promise(() => {}));
  await renderScreen();
  expect((await screen.findAllByLabelText(/Loading|Đang tải/i)).length).toBeGreaterThan(0);
});

test('shows error state when preferences fail to load', async () => {
  fetchPrefsMock.mockRejectedValue(new Error('fail'));
  await renderScreen();
  expect(await screen.findByText(/Something went wrong|Có lỗi/i)).toBeOnTheScreen();
});

test('toggling a switch optimistically updates and rolls back on API error with snackbar', async () => {
  fetchPrefsMock.mockResolvedValue({
    notify_anomaly: true,
    notify_tier: false,
    weekly_summary: false,
  });
  patchPrefsMock.mockRejectedValue(new Error('server error'));

  await renderScreen();

  const weeklySwitch = await screen.findByRole('switch', { name: /Weekly|Hằng tuần/i });
  expect(weeklySwitch.props.accessibilityState).toMatchObject({ checked: false });

  await fireEvent.press(weeklySwitch);

  await waitFor(() => {
    expect(patchPrefsMock).toHaveBeenCalledWith({ weekly_summary: true });
  });
  await waitFor(() => {
    expect(
      screen.getByRole('switch', { name: /Weekly|Hằng tuần/i }).props.accessibilityState,
    ).toMatchObject({
      checked: false,
    });
  });
  expect(useSnackbarStore.getState().message).toBeTruthy();
});

test('guests see hint and disabled notification switches', async () => {
  useAuthStore.getState().setSignedIn({
    id: 'g1',
    email: 'demo@guest.wattprint.local',
    full_name: 'Guest',
    is_active: true,
    roles: [],
  });
  fetchPrefsMock.mockResolvedValue({
    notify_anomaly: true,
    notify_tier: false,
    weekly_summary: false,
  });

  await renderScreen();

  expect(await screen.findByText(/Guest accounts|Tài khoản khách/i)).toBeOnTheScreen();
  const anomalySwitch = await screen.findByRole('switch', { name: /Anomalies|Bất thường/i });
  expect(anomalySwitch.props.accessibilityState).toMatchObject({ disabled: true });
});

test('guests are recognised from /users/me when the store has no user (after a restart)', async () => {
  useAuthStore.getState().setSignedIn();
  fetchMeMock.mockResolvedValue({
    id: 'g1',
    email: 'demo@guest.wattprint.local',
    full_name: 'Guest',
    is_active: true,
    roles: [],
  });
  fetchPrefsMock.mockResolvedValue({
    notify_anomaly: true,
    notify_tier: false,
    weekly_summary: false,
  });

  await renderScreen();

  expect(await screen.findByText(/Guest accounts|Tài khoản khách/i)).toBeOnTheScreen();
});

describe('Android push permission row and switch prompt', () => {
  const originalOs = Platform.OS;
  const originalVersion = Platform.Version;

  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    Object.defineProperty(Platform, 'Version', { value: 33, configurable: true });
    fetchPrefsMock.mockResolvedValue({
      notify_anomaly: false,
      notify_tier: false,
      weekly_summary: false,
    });
    patchPrefsMock.mockResolvedValue({
      notify_anomaly: true,
      notify_tier: false,
      weekly_summary: false,
    });
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOs, configurable: true });
    Object.defineProperty(Platform, 'Version', { value: originalVersion, configurable: true });
    jest.restoreAllMocks();
  });

  test('shows "On this phone" row as Off and requests Android permission when tapped', async () => {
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

    await renderScreen();

    const row = await screen.findByRole('button', { name: /On this phone|Trên máy này/i });
    await fireEvent.press(row);

    await waitFor(() => expect(requestPermissionsAsync).toHaveBeenCalledTimes(1));
  });

  test('opens app settings when tapping "On this phone" after permanent denial', async () => {
    jest.mocked(getPermissionsAsync).mockResolvedValue({
      status: 'denied',
      granted: false,
      canAskAgain: false,
      expires: 'never',
    } as Awaited<ReturnType<typeof getPermissionsAsync>>);
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();

    await renderScreen();

    const row = await screen.findByRole('button', { name: /On this phone|Trên máy này/i });
    await fireEvent.press(row);

    await waitFor(() => expect(openSettings).toHaveBeenCalledTimes(1));
  });

  test('turning a switch on asks Android permission, saves for email and shows snackbar when denied', async () => {
    jest.mocked(getPermissionsAsync).mockResolvedValue({
      status: 'undetermined',
      granted: false,
      canAskAgain: true,
      expires: 'never',
    } as Awaited<ReturnType<typeof getPermissionsAsync>>);
    jest.mocked(requestPermissionsAsync).mockResolvedValue({
      status: 'denied',
      granted: false,
      canAskAgain: true,
      expires: 'never',
    } as Awaited<ReturnType<typeof requestPermissionsAsync>>);

    await renderScreen();

    const anomalySwitch = await screen.findByRole('switch', { name: /Anomalies|Bất thường/i });
    await fireEvent.press(anomalySwitch);

    await waitFor(() => expect(patchPrefsMock).toHaveBeenCalledWith({ notify_anomaly: true }));
    await waitFor(() => expect(requestPermissionsAsync).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(useSnackbarStore.getState().message).toMatch(
        /Notifications are blocked|Máy đang chặn thông báo/i,
      ),
    );
  });

  test('shows "On this phone" as non-interactive when already granted', async () => {
    jest.mocked(getPermissionsAsync).mockResolvedValue({
      status: 'granted',
      granted: true,
      canAskAgain: true,
      expires: 'never',
    } as Awaited<ReturnType<typeof getPermissionsAsync>>);

    await renderScreen();

    expect(await screen.findByText(/On this phone|Trên máy này/i)).toBeOnTheScreen();
    await waitFor(() => expect(screen.getByText(/^(On|Đang bật)$/)).toBeOnTheScreen());
    expect(screen.queryByRole('button', { name: /On this phone|Trên máy này/i })).toBeNull();
  });
});

test('does not show Email Off while consent is loading or after it fails', async () => {
  fetchPrefsMock.mockResolvedValue({
    notify_anomaly: true,
    notify_tier: false,
    weekly_summary: false,
  });
  let rejectConsent!: (error: Error) => void;
  fetchConsentsMock.mockImplementation(
    () =>
      new Promise((_, reject) => {
        rejectConsent = reject;
      }),
  );

  await renderScreen();
  await screen.findByRole('switch', { name: /Weekly|Hằng tuần/i });
  expect(screen.queryByRole('button', { name: /^Email/ })).toBeNull();
  rejectConsent(new Error('fail'));
  await screen.findByText(/Something went wrong|Có lỗi/i);
  expect(screen.queryByRole('button', { name: /^Email/ })).toBeNull();
});

test('disables the other preference switches while a save is pending', async () => {
  fetchPrefsMock.mockResolvedValue({
    notify_anomaly: true,
    notify_tier: false,
    weekly_summary: false,
  });
  patchPrefsMock.mockImplementation(() => new Promise(() => {}));
  await renderScreen();
  await fireEvent.press(await screen.findByRole('switch', { name: /Weekly|Hằng tuần/i }));
  const tier = () => screen.getByRole('switch', { name: /Approaching next tier|Sắp lên bậc/i });
  await waitFor(() => expect(tier().props.accessibilityState.disabled).toBe(true));
  await fireEvent.press(tier());
  expect(patchPrefsMock).toHaveBeenCalledTimes(1);
});

test('explains email is off without hiding push preference choices', async () => {
  fetchPrefsMock.mockResolvedValue({
    notify_anomaly: true,
    notify_tier: false,
    weekly_summary: false,
  });
  fetchConsentsMock.mockResolvedValue([{ purpose: 'email', granted: false }]);
  await renderScreen();
  expect(await screen.findByText(/Email is off|Email đang tắt/i)).toBeOnTheScreen();
});
