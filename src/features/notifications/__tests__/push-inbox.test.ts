import {
  DEFAULT_ACTION_IDENTIFIER,
  addNotificationReceivedListener,
  addNotificationResponseReceivedListener,
  clearLastNotificationResponse,
  getLastNotificationResponse,
  type NotificationResponse,
} from 'expo-notifications';

import { ApiError, NetworkError } from '@/lib/errors';
import { watchPushInbox } from '@/features/notifications/push-inbox';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));

const id = '2d04044a-24e0-4c66-a2ef-8ba865680343';

function makeResponse(
  identifier: string,
  data?: Record<string, unknown>,
  remoteData?: Record<string, string>,
): NotificationResponse {
  return {
    actionIdentifier: DEFAULT_ACTION_IDENTIFIER,
    notification: {
      date: Date.parse('2026-12-11T08:00:00Z'),
      request: {
        identifier,
        content: {
          title: 'T',
          subtitle: null,
          body: 'B',
          data,
          categoryIdentifier: null,
          sound: null,
          threadIdentifier: null,
          image: null,
        },
        trigger: remoteData
          ? {
              type: 'push',
              remoteMessage: {
                collapseKey: null,
                data: remoteData,
                from: null,
                messageId: identifier,
                messageType: null,
                originalPriority: 2,
                priority: 2,
                sentTime: 0,
                to: null,
                ttl: 0,
                notification: null,
              },
            }
          : { type: 'push' },
      },
    },
  };
}

beforeEach(() => jest.clearAllMocks());

it('consumes a cold-start and live tap, deduplicates delivery, and refreshes on receipt', async () => {
  const response = makeResponse('fcm-1', { notification_id: id, target: 'bill' });
  const events: string[] = [];
  const subscription = { remove: jest.fn() };
  jest.mocked(getLastNotificationResponse).mockReturnValue(response);
  jest.mocked(addNotificationReceivedListener).mockReturnValue(subscription);
  jest.mocked(addNotificationResponseReceivedListener).mockReturnValue(subscription);

  const stop = watchPushInbox({
    active: () => true,
    refresh: () => events.push('refresh'),
    markRead: async (notificationId) => {
      events.push(notificationId);
    },
    open: (path) => events.push(path),
  });
  const live = jest.mocked(addNotificationResponseReceivedListener).mock.calls[0][0];
  live(response);
  await Promise.resolve();
  live(makeResponse('fcm-2', { notification_id: id, target: 'bill' }));
  await Promise.resolve();
  const received = jest.mocked(addNotificationReceivedListener).mock.calls[0][0];
  received(response.notification);
  stop();

  expect(clearLastNotificationResponse).toHaveBeenCalledTimes(2);
  expect(events).toEqual([id, 'refresh', '/money', id, 'refresh', '/money', 'refresh']);
});

it('does not navigate when the server rejects ownership with 404, but still opens on network error', async () => {
  const events: string[] = [];
  jest.mocked(getLastNotificationResponse).mockReturnValue(null);

  const stop = watchPushInbox({
    active: () => true,
    refresh: () => events.push('refresh'),
    markRead: async (notificationId) => {
      if (notificationId === id) {
        throw new ApiError(404, 'Not found', { code: 'notification_not_found' });
      }
      throw new NetworkError('offline');
    },
    open: (path) => events.push(path),
  });
  const live = jest.mocked(addNotificationResponseReceivedListener).mock.calls[0][0];

  live(makeResponse('fcm-other', { notification_id: id, target: 'alerts' }));
  await new Promise((resolve) => setImmediate(resolve));
  expect(events).toEqual([]);

  const ownId = '3e15155b-35f1-4d77-b3f0-9cb976791454';
  live(makeResponse('fcm-offline', undefined, { notification_id: ownId, target: 'stats' }));
  await new Promise((resolve) => setImmediate(resolve));
  expect(events).toEqual(['/stats']);

  stop();
});

it('caps waiting on POST /read with a short timeout and still refreshes without double-navigating', async () => {
  jest.useFakeTimers();
  try {
    const events: string[] = [];
    let finishRead!: () => void;
    jest.mocked(getLastNotificationResponse).mockReturnValue(null);

    const stop = watchPushInbox({
      active: () => true,
      refresh: () => events.push('refresh'),
      markRead: () =>
        new Promise<void>((resolve) => {
          finishRead = resolve;
        }),
      open: (path) => events.push(path),
    });
    const live = jest.mocked(addNotificationResponseReceivedListener).mock.calls[0][0];

    live(makeResponse('fcm-slow', { notification_id: id, target: 'plan' }));
    await jest.advanceTimersByTimeAsync(1499);
    expect(events).toEqual([]);

    await jest.advanceTimersByTimeAsync(1);
    expect(events).toEqual(['/plan']);

    finishRead();
    await Promise.resolve();
    expect(events).toEqual(['/plan', 'refresh']);

    stop();
  } finally {
    jest.useRealTimers();
  }
});

it('passes conversationId through when a wappi push is tapped', async () => {
  const conversationId = '4f26266c-4602-4e88-a401-0dc087802565';
  const opened: { path: string; id: string; conversationId?: string }[] = [];
  jest.mocked(getLastNotificationResponse).mockReturnValue(null);

  const stop = watchPushInbox({
    active: () => true,
    refresh: jest.fn(),
    markRead: async () => undefined,
    open: (path, notificationId, convId) =>
      opened.push({ path, id: notificationId, conversationId: convId }),
  });
  const live = jest.mocked(addNotificationResponseReceivedListener).mock.calls[0][0];

  live(
    makeResponse('fcm-wappi', {
      notification_id: id,
      target: 'wappi',
      conversation_id: conversationId,
    }),
  );
  await Promise.resolve();
  stop();

  expect(opened).toEqual([{ path: '/wappi', id, conversationId }]);
});

it('cancels the read timeout when stopped before it fires', async () => {
  jest.useFakeTimers();
  try {
    const events: string[] = [];
    jest.mocked(getLastNotificationResponse).mockReturnValue(null);

    const stop = watchPushInbox({
      active: () => true,
      refresh: () => events.push('refresh'),
      markRead: () => new Promise(() => undefined),
      open: (path) => events.push(path),
    });
    const live = jest.mocked(addNotificationResponseReceivedListener).mock.calls[0][0];

    live(makeResponse('fcm-unmount', { notification_id: id, target: 'plan' }));
    stop();
    await jest.advanceTimersByTimeAsync(5000);
    expect(events).toEqual([]);
  } finally {
    jest.useRealTimers();
  }
});
