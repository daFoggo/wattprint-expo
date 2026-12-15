import { knownNotificationRoute, notificationRoute } from '@/features/notifications/routes';
import {
  formatNotificationTime,
  isTierWarningNotification,
  notificationGroups,
  parsePushTap,
} from '@/features/notifications/inbox';
import { inboxSchema } from '@/features/notifications/schemas';

const id = '2d04044a-24e0-4c66-a2ef-8ba865680343';

test.each([
  ['alerts', '/alerts'],
  ['bill', '/money'],
  ['plan', '/plan'],
  ['stats', '/stats'],
])('routes the backend target %s', (target, path) => {
  expect(knownNotificationRoute(target)).toBe(path);
  expect(notificationRoute(target)).toBe(path);
});

it('rejects unknown destinations and untrusted identifiers', () => {
  expect(knownNotificationRoute('/settings/account')).toBeNull();
  expect(knownNotificationRoute('constructor')).toBeNull();
  expect(knownNotificationRoute(null)).toBeNull();
  expect(notificationRoute('/settings/account')).toBe('/notifications');
  expect(notificationRoute('constructor')).toBe('/notifications');
  expect(parsePushTap({ notification_id: '../read-all', target: 'bill' })).toBeNull();
  expect(parsePushTap({ notification_id: id, target: '' })).toEqual({
    id,
    path: '/notifications',
  });
});

it('identifies tier-near notifications whether signalled by kind or bill target', () => {
  const base = {
    id,
    channel: 'push',
    status: 'SENT',
    title: 'T',
    body: 'B',
    created_at: '2026-12-11T10:00:00Z',
    sent_at: null,
    read_at: null,
  };
  expect(isTierWarningNotification({ ...base, kind: 'alert', target: 'bill' })).toBe(true);
  expect(isTierWarningNotification({ ...base, kind: 'tier_near', target: 'bill' })).toBe(true);
  expect(isTierWarningNotification({ ...base, kind: 'alert', target: 'alerts' })).toBe(false);
  expect(isTierWarningNotification({ ...base, kind: 'weekly', target: 'stats' })).toBe(false);
});

it('groups valid inbox rows in Vietnam time and preserves backend order', () => {
  const rows = inboxSchema.parse(
    ['2026-12-11T17:00:00Z', '2026-12-11T16:59:00Z', '2026-12-10T16:59:00Z'].map((created_at) => ({
      id,
      created_at,
      kind: 'alert',
      channel: 'push',
      status: 'SENT',
      title: 'T',
      body: 'B',
      target: 'bill',
      sent_at: null,
      read_at: null,
    })),
  );
  expect(notificationGroups(rows, Date.parse('2026-12-11T17:00:00Z'))).toEqual({
    today: [rows[0]],
    yesterday: [rows[1]],
    older: [rows[2]],
  });
});

it('formats notification timestamps in Vietnam time, with day and month for older items', () => {
  expect(formatNotificationTime('2026-12-11T01:05:00Z', 'vi')).toMatch(/08:05/);
  expect(formatNotificationTime('2026-12-11T01:05:00Z', 'vi')).not.toMatch(/11\/12/);

  const olderVi = formatNotificationTime('2026-12-08T17:05:00Z', 'vi', true);
  expect(olderVi).toMatch(/9\/12/);
  expect(olderVi).toMatch(/00:05/);

  const olderEn = formatNotificationTime('2026-12-08T17:05:00Z', 'en', true);
  expect(olderEn).toMatch(/12\/9/);
  expect(olderEn).toMatch(/12:05/);
});
