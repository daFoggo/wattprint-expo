import type { Href } from 'expo-router';

const paths = {
  '/dashboard': '/',
  '/dashboard/devices': '/devices',
  '/dashboard/bill': '/money',
  '/dashboard/statistics': '/stats',
  '/dashboard/settings': '/settings',
  '/dashboard/alerts': '/alerts',
  '/dashboard/plan': '/plan',
  '/bill': '/money',
  '/money': '/money',
  '/money/forecast': '/money/forecast',
  '/devices': '/devices',
  '/stats': '/stats',
  '/stats/usage': '/stats/usage',
  '/stats/rooms': '/stats/rooms',
  '/stats/peers': '/stats/peers',
  '/stats/standby': '/stats/standby',
  '/plan': '/plan',
  '/alerts': '/alerts',
  '/settings': '/settings',
} satisfies Record<string, Href>;

export function widgetHref(url: string) {
  const path = url.split(/[?#]/, 1)[0];
  return Object.hasOwn(paths, path) ? paths[path as keyof typeof paths] : undefined;
}
