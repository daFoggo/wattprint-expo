import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { getPermissionsAsync, requestPermissionsAsync } from 'expo-notifications';
import type { ReactNode } from 'react';
import { Linking, Platform } from 'react-native';

import { i18n } from '@/i18n';
import { useSnackbarStore } from '@/stores/snackbar-store';
import { usePushPermission } from '@/features/notifications/hooks/use-push-permission';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));

const originalOs = Platform.OS;
const originalVersion = Platform.Version;

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

beforeEach(async () => {
  jest.clearAllMocks();
  await i18n.changeLanguage('vi');
  useSnackbarStore.getState().hide();
  Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
  Object.defineProperty(Platform, 'Version', { value: 33, configurable: true });
});

afterEach(() => {
  useSnackbarStore.getState().hide();
  Object.defineProperty(Platform, 'OS', { value: originalOs, configurable: true });
  Object.defineProperty(Platform, 'Version', { value: originalVersion, configurable: true });
  jest.restoreAllMocks();
});

it('asks Android permission on enable when undetermined and shows blocked snackbar if denied', async () => {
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

  const { result } = await renderHook(() => usePushPermission(true), { wrapper: makeWrapper() });
  await waitFor(() => expect(result.current.permission).toBe('off'));

  result.current.enable();

  await waitFor(() =>
    expect(useSnackbarStore.getState().message).toBe(i18n.t('notifications.push.blocked')),
  );
  expect(requestPermissionsAsync).toHaveBeenCalledTimes(1);
});

it('opens system settings on enable when Android permanently blocked prompts', async () => {
  jest.mocked(getPermissionsAsync).mockResolvedValue({
    status: 'denied',
    granted: false,
    canAskAgain: false,
    expires: 'never',
  } as Awaited<ReturnType<typeof getPermissionsAsync>>);
  const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();

  const { result } = await renderHook(() => usePushPermission(true), { wrapper: makeWrapper() });
  await waitFor(() => expect(result.current.permission).toBe('blocked'));

  result.current.enable();

  await waitFor(() => expect(openSettings).toHaveBeenCalledTimes(1));
  expect(requestPermissionsAsync).not.toHaveBeenCalled();
});

it('shows blocked snackbar without leaving the app when toggling a switch while blocked', async () => {
  jest.mocked(getPermissionsAsync).mockResolvedValue({
    status: 'denied',
    granted: false,
    canAskAgain: false,
    expires: 'never',
  } as Awaited<ReturnType<typeof getPermissionsAsync>>);
  const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();

  const { result } = await renderHook(() => usePushPermission(true), { wrapper: makeWrapper() });
  await waitFor(() => expect(result.current.permission).toBe('blocked'));

  result.current.requestOnToggle();

  await waitFor(() =>
    expect(useSnackbarStore.getState().message).toBe(i18n.t('notifications.push.blocked')),
  );
  expect(openSettings).not.toHaveBeenCalled();
});
