import { apiClient } from '@/lib/auth/session';
import {
  fetchInbox,
  fetchNotificationPreferences,
  markInboxRead,
  patchNotificationPreferences,
} from '@/features/notifications/api';
import { inboxSchema, notificationPreferencesSchema } from '@/features/notifications/schemas';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
const request = apiClient.request as jest.Mock;

const prefs = { notifyAnomaly: true, notifyTier: false, weeklySummary: true };

beforeEach(() => request.mockReset());

test('parses snake_case preferences and inbox items into camelCase', () => {
  expect(
    notificationPreferencesSchema.parse({
      notify_anomaly: true,
      notify_tier: false,
      weekly_summary: true,
    }),
  ).toEqual(prefs);
  expect(
    inboxSchema.parse([
      {
        id: '2d04044a-24e0-4c66-a2ef-8ba865680343',
        kind: 'alert',
        channel: 'push',
        status: 'sent',
        title: 'Title',
        body: 'Body',
        target: null,
        created_at: '2026-12-01T10:00:00Z',
        sent_at: '2026-12-01T10:00:05Z',
        read_at: null,
      },
    ]),
  ).toEqual([
    expect.objectContaining({
      createdAt: '2026-12-01T10:00:00Z',
      sentAt: '2026-12-01T10:00:05Z',
      readAt: null,
    }),
  ]);
});

test('fetches notification preferences from /users/me/preferences', async () => {
  request.mockResolvedValue(prefs);
  await expect(fetchNotificationPreferences()).resolves.toEqual(prefs);
  expect(request).toHaveBeenCalledWith(
    '/users/me/preferences',
    expect.objectContaining({ schema: expect.anything() }),
  );
});

test('patches notification preferences with snake_case body on PATCH /users/me/preferences', async () => {
  request.mockResolvedValue({ ...prefs, weeklySummary: false });
  await expect(patchNotificationPreferences({ weeklySummary: false })).resolves.toEqual({
    ...prefs,
    weeklySummary: false,
  });
  expect(request).toHaveBeenCalledWith(
    '/users/me/preferences',
    expect.objectContaining({
      method: 'PATCH',
      body: { weekly_summary: false },
      schema: expect.anything(),
    }),
  );
});

test('fetches inbox notifications from GET /notifications', async () => {
  request.mockResolvedValue([]);
  await expect(fetchInbox()).resolves.toEqual([]);
  expect(request).toHaveBeenCalledWith(
    '/notifications',
    expect.objectContaining({ schema: expect.anything() }),
  );
});

test('marks one notification or all notifications read', async () => {
  request.mockResolvedValue(undefined);
  await markInboxRead('2d04044a-24e0-4c66-a2ef-8ba865680343');
  expect(request).toHaveBeenLastCalledWith(
    '/notifications/2d04044a-24e0-4c66-a2ef-8ba865680343/read',
    expect.objectContaining({ method: 'POST', schema: expect.anything() }),
  );

  await markInboxRead();
  expect(request).toHaveBeenLastCalledWith(
    '/notifications/read-all',
    expect.objectContaining({ method: 'POST', schema: expect.anything() }),
  );
});
