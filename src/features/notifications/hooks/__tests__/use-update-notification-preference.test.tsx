import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { patchNotificationPreferences } from '@/features/notifications/api';
import { notificationKeys } from '@/features/notifications/queries';
import type { NotificationPreferences } from '@/features/notifications/schemas';
import { useUpdateNotificationPreference } from '@/features/notifications/hooks/use-update-notification-preference';

jest.mock('@/features/notifications/api', () => ({
  fetchNotificationPreferences: jest.fn(),
  patchNotificationPreferences: jest.fn(),
}));

const patchMock = patchNotificationPreferences as jest.Mock;

function makeWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

const initial: NotificationPreferences = {
  notifyAnomaly: true,
  notifyTier: false,
  weeklySummary: false,
};

beforeEach(() => patchMock.mockReset());

test('optimistically toggles preference and rolls back on API error', async () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  client.setQueryData(notificationKeys.preferences(), initial);

  let rejectPatch!: (err: Error) => void;
  patchMock.mockImplementation(
    () =>
      new Promise((_resolve, reject) => {
        rejectPatch = reject;
      }),
  );

  const { result } = await renderHook(() => useUpdateNotificationPreference(), {
    wrapper: makeWrapper(client),
  });

  await act(async () => {
    result.current.mutate({ weeklySummary: true });
  });

  await waitFor(() => {
    expect(client.getQueryData<NotificationPreferences>(notificationKeys.preferences())).toEqual({
      ...initial,
      weeklySummary: true,
    });
  });

  await act(async () => {
    rejectPatch(new Error('network down'));
  });

  await waitFor(() => {
    expect(result.current.isError).toBe(true);
  });

  expect(client.getQueryData<NotificationPreferences>(notificationKeys.preferences())).toEqual(
    initial,
  );
});

test('updates cache with server response on success', async () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  client.setQueryData(notificationKeys.preferences(), initial);
  const saved: NotificationPreferences = { ...initial, notifyTier: true };
  patchMock.mockResolvedValue(saved);

  const { result } = await renderHook(() => useUpdateNotificationPreference(), {
    wrapper: makeWrapper(client),
  });

  await act(async () => {
    await result.current.mutateAsync({ notifyTier: true });
  });

  expect(client.getQueryData<NotificationPreferences>(notificationKeys.preferences())).toEqual(
    saved,
  );
});

test('ends on the last user intent after a rapid double toggle', async () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  client.setQueryData(notificationKeys.preferences(), initial);

  let resolveFirst!: (val: NotificationPreferences) => void;
  let resolveSecond!: (val: NotificationPreferences) => void;
  patchMock
    .mockImplementationOnce(
      () =>
        new Promise<NotificationPreferences>((resolve) => {
          resolveFirst = resolve;
        }),
    )
    .mockImplementationOnce(
      () =>
        new Promise<NotificationPreferences>((resolve) => {
          resolveSecond = resolve;
        }),
    );

  const { result } = await renderHook(() => useUpdateNotificationPreference(), {
    wrapper: makeWrapper(client),
  });

  await act(async () => {
    result.current.mutate({ weeklySummary: true });
    result.current.mutate({ weeklySummary: false });
  });

  const cached = () =>
    client.getQueryData<NotificationPreferences>(notificationKeys.preferences())?.weeklySummary;
  expect(cached()).toBe(false);

  await act(async () => {
    resolveFirst({ ...initial, weeklySummary: true });
  });
  // Saves run one at a time; the first answer must not undo the later tap.
  await waitFor(() => expect(patchMock).toHaveBeenCalledTimes(2));
  expect(cached()).toBe(false);
  await act(async () => {
    resolveSecond({ ...initial, weeklySummary: false });
  });

  await waitFor(() => {
    expect(result.current.isPending).toBe(false);
  });
  expect(cached()).toBe(false);
});

test('a failed save rolls back only its own field while a later save is queued', async () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  client.setQueryData(notificationKeys.preferences(), initial);
  patchMock
    .mockRejectedValueOnce(new Error('nope'))
    .mockImplementationOnce(() => new Promise(() => {}));
  const { result } = await renderHook(() => useUpdateNotificationPreference(), {
    wrapper: makeWrapper(client),
  });

  await act(async () => {
    result.current.mutate({ weeklySummary: !initial.weeklySummary });
    result.current.mutate({ notifyTier: !initial.notifyTier });
  });

  await waitFor(() => expect(patchMock).toHaveBeenCalledTimes(2));
  expect(client.getQueryData(notificationKeys.preferences())).toEqual({
    ...initial,
    notifyTier: !initial.notifyTier,
  });
});

test('keeps latest intent without flicker when first of three rapid taps on one row fails', async () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  client.setQueryData(notificationKeys.preferences(), initial);

  let rejectFirst!: (err: Error) => void;
  let resolveSecond!: (val: NotificationPreferences) => void;
  let resolveThird!: (val: NotificationPreferences) => void;
  patchMock
    .mockImplementationOnce(
      () =>
        new Promise<NotificationPreferences>((_resolve, reject) => {
          rejectFirst = reject;
        }),
    )
    .mockImplementationOnce(
      () =>
        new Promise<NotificationPreferences>((resolve) => {
          resolveSecond = resolve;
        }),
    )
    .mockImplementationOnce(
      () =>
        new Promise<NotificationPreferences>((resolve) => {
          resolveThird = resolve;
        }),
    );

  const { result } = await renderHook(() => useUpdateNotificationPreference(), {
    wrapper: makeWrapper(client),
  });

  await act(async () => {
    result.current.mutate({ weeklySummary: true });
    result.current.mutate({ weeklySummary: false });
    result.current.mutate({ weeklySummary: true });
  });

  const cached = () =>
    client.getQueryData<NotificationPreferences>(notificationKeys.preferences())?.weeklySummary;
  expect(cached()).toBe(true);

  const seenValues: (boolean | undefined)[] = [];
  const unsubscribe = client.getQueryCache().subscribe((event) => {
    if (event.type === 'updated' && event.action.type === 'success') {
      seenValues.push(cached());
    }
  });

  await act(async () => {
    rejectFirst(new Error('first failed'));
  });
  await waitFor(() => expect(patchMock).toHaveBeenCalledTimes(2));
  expect(cached()).toBe(true);

  await act(async () => {
    resolveSecond({ ...initial, weeklySummary: false });
  });
  await waitFor(() => expect(patchMock).toHaveBeenCalledTimes(3));
  expect(cached()).toBe(true);

  await act(async () => {
    resolveThird({ ...initial, weeklySummary: true });
  });
  await waitFor(() => expect(result.current.isPending).toBe(false));
  unsubscribe();

  expect(seenValues.length).toBeGreaterThan(0);
  expect(seenValues).not.toContain(false);
  expect(cached()).toBe(true);
});

test('rolls back to confirmed server baseline when two rapid taps on one row both fail', async () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  client.setQueryData(notificationKeys.preferences(), initial);

  let rejectFirst!: (err: Error) => void;
  let rejectSecond!: (err: Error) => void;
  patchMock
    .mockImplementationOnce(
      () =>
        new Promise<NotificationPreferences>((_resolve, reject) => {
          rejectFirst = reject;
        }),
    )
    .mockImplementationOnce(
      () =>
        new Promise<NotificationPreferences>((_resolve, reject) => {
          rejectSecond = reject;
        }),
    );

  const { result } = await renderHook(() => useUpdateNotificationPreference(), {
    wrapper: makeWrapper(client),
  });

  await act(async () => {
    result.current.mutate({ weeklySummary: true });
    result.current.mutate({ weeklySummary: false });
  });

  const cached = () =>
    client.getQueryData<NotificationPreferences>(notificationKeys.preferences())?.weeklySummary;
  const seenValues: (boolean | undefined)[] = [];
  const unsubscribe = client.getQueryCache().subscribe((event) => {
    if (event.type === 'updated' && event.action.type === 'success') {
      seenValues.push(cached());
    }
  });

  await act(async () => {
    rejectFirst(new Error('first failed'));
  });
  await waitFor(() => expect(patchMock).toHaveBeenCalledTimes(2));

  await act(async () => {
    rejectSecond(new Error('second failed'));
  });
  await waitFor(() => expect(result.current.isPending).toBe(false));
  unsubscribe();

  expect(seenValues.length).toBeGreaterThan(0);
  expect(seenValues).not.toContain(true);
  expect(cached()).toBe(false);
});

test('rolls back to confirmed server value when first tap succeeds and second tap fails', async () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  client.setQueryData(notificationKeys.preferences(), initial);

  let resolveFirst!: (val: NotificationPreferences) => void;
  let rejectSecond!: (err: Error) => void;
  patchMock
    .mockImplementationOnce(
      () =>
        new Promise<NotificationPreferences>((resolve) => {
          resolveFirst = resolve;
        }),
    )
    .mockImplementationOnce(
      () =>
        new Promise<NotificationPreferences>((_resolve, reject) => {
          rejectSecond = reject;
        }),
    );

  const { result } = await renderHook(() => useUpdateNotificationPreference(), {
    wrapper: makeWrapper(client),
  });

  await act(async () => {
    result.current.mutate({ weeklySummary: true });
    result.current.mutate({ weeklySummary: false });
  });

  await act(async () => {
    resolveFirst({ ...initial, weeklySummary: true });
  });
  await waitFor(() => expect(patchMock).toHaveBeenCalledTimes(2));

  await act(async () => {
    rejectSecond(new Error('second failed'));
  });
  await waitFor(() => expect(result.current.isPending).toBe(false));

  expect(
    client.getQueryData<NotificationPreferences>(notificationKeys.preferences())?.weeklySummary,
  ).toBe(true);
});
