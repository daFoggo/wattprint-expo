import { redirectAuthReturn } from '@/lib/auth/redirect';

describe('redirectAuthReturn', () => {
  it.each([
    'wattprint://auth?code=1&state=2',
    'wattprint-dev://auth?code=1',
    'wattprint-preview://auth?code=1',
    'wattprint://auth',
    '/auth?code=1',
    'auth',
  ])('sends the Keycloak return URL %s to the root on a cold start', (path) => {
    expect(redirectAuthReturn(path, true)).toBe('/');
  });

  it.each(['wattprint-dev://auth?code=1&kc_action_status=success', '/auth?code=1'])(
    'leaves the current screen in place when %s arrives while the app runs',
    (path) => {
      // expo-router skips an empty href, so the account screen stays where it was.
      expect(redirectAuthReturn(path, false)).toBe('');
    },
  );

  it.each(['/', '/devices', 'wattprint://devices', '/authors'])('keeps %s', (path) => {
    expect(redirectAuthReturn(path, true)).toBe(path);
    expect(redirectAuthReturn(path, false)).toBe(path);
  });
});
