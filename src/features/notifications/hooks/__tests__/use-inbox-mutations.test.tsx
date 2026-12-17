import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { markInboxRead } from '@/features/notifications/api';
import { notificationKeys } from '@/features/notifications/queries';
import type { InboxNotification } from '@/features/notifications/schemas';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
} from '@/features/notifications/hooks/use-inbox-mutations';

jest.mock('@/features/notifications/api', () => ({
  markInboxRead: jest.fn(),
  fetchInbox: jest.fn(),
  fetchNotificationPreferences: jest.fn(),
  patchNotificationPreferences: jest.fn(),
}));

const rows: InboxNotification[] = [
  {
    id: '2d04044a-24e0-4c66-a2ef-8ba865680343',
    kind: 'alert',
    channel: 'push',
    status: 'SENT',
    title: 'Tier near',
    body: 'Approaching tier 5',
    target: 'bill',
    conversationId: null,
    createdAt: '2026-12-11T10:00:00Z',
    sentAt: '2026-12-11T10:00:01Z',
    readAt: null,
  },
  {
    id: '3e15155b-35f1-4d77-b3f0-9cb976791454',
    kind: 'weekly',
    channel: 'push',
    status: 'SENT',
    title: 'Weekly summary',
    body: 'Used 40 kWh',
    target: 'stats',
    conversationId: null,
    createdAt: '2026-12-10T01:00:00Z',
    sentAt: '2026-12-10T01:00:01Z',
    readAt: null,
  },
];

function setup() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  client.setQueryData(notificationKeys.inbox(), rows);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

beforeEach(() => jest.clearAllMocks());

it('optimistically marks one notification read and rolls back on failure', async () => {
  let rejectCall!: (error: Error) => void;
  jest.mocked(markInboxRead).mockImplementation(
    () =>
      new Promise((_, reject) => {
        rejectCall = reject;
      }),
  );
  const { client, wrapper } = setup();
  const { result } = await renderHook(() => useMarkNotificationRead(), { wrapper });

  result.current.mutate(rows[0].id);

  await waitFor(() => {
    const cached = client.getQueryData<InboxNotification[]>(notificationKeys.inbox());
    expect(cached?.[0].readAt).not.toBeNull();
    expect(cached?.[1].readAt).toBeNull();
  });

  rejectCall(new Error('offline'));

  await waitFor(() => {
    const cached = client.getQueryData<InboxNotification[]>(notificationKeys.inbox());
    expect(cached?.[0].readAt).toBeNull();
  });
});

it('optimistically marks all notifications read', async () => {
  jest.mocked(markInboxRead).mockResolvedValue(undefined);
  const { client, wrapper } = setup();
  const { result } = await renderHook(() => useMarkAllNotificationsRead(), { wrapper });

  result.current.mutate();

  await waitFor(() => {
    const cached = client.getQueryData<InboxNotification[]>(notificationKeys.inbox());
    expect(cached?.every((item) => item.readAt !== null)).toBe(true);
  });
  expect(markInboxRead).toHaveBeenCalledWith();
});

it('undoes only the failed row and waits for the last mark before refetching', async () => {
  const calls: { resolve: () => void; reject: (error: Error) => void }[] = [];
  jest.mocked(markInboxRead).mockImplementation(
    () =>
      new Promise<undefined>((resolve, reject) => {
        calls.push({ resolve: () => resolve(undefined), reject });
      }),
  );
  const { client, wrapper } = setup();
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  const { result } = await renderHook(() => useMarkNotificationRead(), { wrapper });
  const readAt = () =>
    client.getQueryData<InboxNotification[]>(notificationKeys.inbox())?.map((row) => row.readAt);

  result.current.mutate(rows[0].id);
  result.current.mutate(rows[1].id);
  await waitFor(() => expect(calls).toHaveLength(2));
  calls[0].reject(new Error('offline'));

  await waitFor(() => expect(readAt()?.[0]).toBeNull());
  expect(readAt()?.[1]).not.toBeNull();
  expect(invalidate).not.toHaveBeenCalled();
  calls[1].resolve();
  await waitFor(() => expect(invalidate).toHaveBeenCalledTimes(1));
});
