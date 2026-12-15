import { apiClient } from '@/lib/auth/session';
import {
  fetchInbox,
  fetchNotificationPreferences,
  markInboxRead,
  patchNotificationPreferences,
} from '@/features/notifications/api';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));
const request = apiClient.request as jest.Mock;

const prefs = { notify_anomaly: true, notify_tier: false, weekly_summary: true };

beforeEach(() => request.mockReset());

test('fetches notification preferences from /users/me/preferences', async () => {
  request.mockResolvedValue(prefs);
  await expect(fetchNotificationPreferences()).resolves.toEqual(prefs);
  expect(request).toHaveBeenCalledWith(
    '/users/me/preferences',
    expect.objectContaining({ schema: expect.anything() }),
  );
});

test('patches notification preferences with PATCH /users/me/preferences', async () => {
  request.mockResolvedValue({ ...prefs, weekly_summary: false });
  await expect(patchNotificationPreferences({ weekly_summary: false })).resolves.toEqual({
    ...prefs,
    weekly_summary: false,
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
