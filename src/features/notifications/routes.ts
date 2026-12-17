export type KnownNotificationRoute = '/alerts' | '/money' | '/plan' | '/stats' | '/wappi';
export type NotificationRoute = KnownNotificationRoute | '/notifications';

export function knownNotificationRoute(target: unknown): KnownNotificationRoute | null {
  switch (target) {
    case 'alerts':
      return '/alerts';
    case 'bill':
      return '/money';
    case 'plan':
      return '/plan';
    case 'stats':
      return '/stats';
    case 'wappi':
      return '/wappi';
    default:
      return null;
  }
}

export function notificationRoute(target: unknown): NotificationRoute {
  return knownNotificationRoute(target) ?? '/notifications';
}
