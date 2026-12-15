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
    created_at: '2026-12-11T10:00:00Z',
    sent_at: '2026-12-11T10:00:01Z',
    read_at: null,
  },
  {
    id: '3e15155b-35f1-4d77-b3f0-9cb976791454',
    kind: 'weekly',
    channel: 'push',
    status: 'SENT',
    title: 'Weekly summary',
    body: 'Used 40 kWh',
    target: 'stats',
    created_at: '2026-12-10T01:00:00Z',
    sent_at: '2026-12-10T01:00:01Z',
    read_at: null,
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
    expect(cached?.[0].read_at).not.toBeNull();
    expect(cached?.[1].read_at).toBeNull();
  });

  rejectCall(new Error('offline'));

  await waitFor(() => {
    const cached = client.getQueryData<InboxNotification[]>(notificationKeys.inbox());
    expect(cached?.[0].read_at).toBeNull();
  });
});

it('optimistically marks all notifications read', async () => {
  jest.mocked(markInboxRead).mockResolvedValue(undefined);
  const { client, wrapper } = setup();
  const { result } = await renderHook(() => useMarkAllNotificationsRead(), { wrapper });

  result.current.mutate();

  await waitFor(() => {
    const cached = client.getQueryData<InboxNotification[]>(notificationKeys.inbox());
    expect(cached?.every((item) => item.read_at !== null)).toBe(true);
  });
  expect(markInboxRead).toHaveBeenCalledWith();
});
