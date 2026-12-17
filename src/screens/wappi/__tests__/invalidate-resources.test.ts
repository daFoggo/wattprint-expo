import { alertsKeys } from '@/features/alerts/queries';
import { invalidateResources } from '@/screens/wappi/invalidate-resources';
import { notificationKeys } from '@/features/notifications/queries';
import { planKeys } from '@/features/plan/queries';
import { createTestQueryClient } from '@/test/render';

jest.mock('@/lib/auth/session', () => ({ apiClient: { request: jest.fn() } }));

function setup() {
  const client = createTestQueryClient();
  const spy = jest.spyOn(client, 'invalidateQueries').mockResolvedValue();
  return { client, spy };
}
const keys = (spy: jest.SpyInstance) => spy.mock.calls.map(([f]) => f.queryKey);

test('maps each resource to its query keys', async () => {
  const { client, spy } = setup();
  await invalidateResources(client, 'h1', [
    'watches',
    'alerts',
    'plan',
    'notification_prefs',
    'notifications',
  ]);
  expect(keys(spy)).toHaveLength(5);
  expect(keys(spy)).toEqual(
    expect.arrayContaining([
      alertsKeys.watches('h1'),
      alertsKeys.inbox('h1'),
      planKeys.home('h1'),
      notificationKeys.preferences(),
      notificationKeys.inbox(),
    ]),
  );
});

test('ignores a resource this app does not know', async () => {
  const { client, spy } = setup();
  await invalidateResources(client, 'h1', ['future']);
  expect(spy).not.toHaveBeenCalled();
});

test('waits for a pending preference mutation before refreshing that key', async () => {
  const { client, spy } = setup();
  let release!: () => void;
  const mutation = client.getMutationCache().build(client, {
    mutationKey: notificationKeys.preferences(),
    mutationFn: () => new Promise<void>((resolve) => (release = resolve)),
  });
  void mutation.execute(undefined);
  await Promise.resolve();
  const done = invalidateResources(client, 'h1', ['notification_prefs', 'watches']);
  await Promise.resolve();
  expect(keys(spy)).toEqual([alertsKeys.watches('h1')]);
  release();
  await done;
  expect(keys(spy)).toEqual([alertsKeys.watches('h1'), notificationKeys.preferences()]);
});
