// Keycloak redirects the system browser to `<scheme>://auth?code=...` (wattprint, wattprint-dev, wattprint-preview). expo-auth-session reads that
// URL itself; the router must not treat it as a route (there is none). While the app runs, return ''
// (expo-router skips an empty href) so an account step keeps the screen it started from; on a cold
// start, open the app root. Needs a dev client or a release build: Expo Go's `exp://` URL is not a
// registered redirect.
export function redirectAuthReturn(path: string, initial: boolean): string {
  if (!/^([a-z][a-z0-9+.-]*:\/\/)?\/?auth(\?|\/|$)/i.test(path)) return path;
  return initial ? '/' : '';
}
