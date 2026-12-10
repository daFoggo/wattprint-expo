import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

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

import { NotificationsSettingsScreen } from './notifications';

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
  expect(await screen.findByLabelText(/Loading|Đang tải/i)).toBeOnTheScreen();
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
  const anomalySwitch = screen.getByRole('switch', { name: /Anomalies|Bất thường/i });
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
