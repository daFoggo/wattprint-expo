import { apiClient } from '@/lib/session';

import { fetchNotificationPreferences, patchNotificationPreferences } from './api';

jest.mock('@/lib/session', () => ({ apiClient: { request: jest.fn() } }));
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
