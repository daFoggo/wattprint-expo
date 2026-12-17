import { targetHref } from '@/features/copilot/actions/targets';

const uuid = '0198a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b';

test.each([
  [{ key: 'alerts', params: {} }, '/alerts'],
  [
    { key: 'alerts', params: { watch: uuid } },
    { pathname: '/alerts', params: { watch: uuid } },
  ],
  [
    { key: 'device', params: { id: uuid } },
    { pathname: '/devices/[id]', params: { id: uuid } },
  ],
  [{ key: 'devices', params: {} }, '/devices'],
  [{ key: 'bill', params: {} }, '/money'],
  [{ key: 'bill.forecast', params: {} }, '/money/forecast'],
  [{ key: 'stats', params: {} }, '/stats'],
  [{ key: 'stats.standby', params: {} }, '/stats/standby'],
  [{ key: 'stats.peers', params: {} }, '/stats/peers'],
  [{ key: 'plan', params: {} }, '/plan'],
  [
    { key: 'plan.new', params: { add: [uuid] } },
    { pathname: '/plan/new', params: { add: [uuid] } },
  ],
  [
    { key: 'plan.record', params: { id: uuid } },
    { pathname: '/plan/[id]', params: { id: uuid } },
  ],
  [{ key: 'notifications', params: {} }, '/notifications'],
  [{ key: 'settings.notifications', params: {} }, '/settings/notifications'],
  [{ key: 'settings.privacy', params: {} }, '/settings/privacy'],
  [{ key: 'settings.home', params: {} }, '/settings/home'],
  [{ key: 'settings.account', params: {} }, '/settings/account'],
])('maps %j', (target, href) => {
  expect(targetHref(target)).toEqual(href);
});

test.each([
  { key: 'unknown.page', params: {} },
  { key: 'device', params: { id: 'not-a-uuid' } },
  { key: 'device', params: {} },
  { key: 'alerts', params: { watch: '../../etc' } },
  { key: 'plan.new', params: { add: ['x'] } },
  { key: 'plan.record', params: { id: 5 } },
])('ignores %j', (target) => {
  expect(targetHref(target)).toBeUndefined();
});

test('ignores a missing target', () => {
  expect(targetHref(null)).toBeUndefined();
});
