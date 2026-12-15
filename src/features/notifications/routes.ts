export type KnownNotificationRoute = '/alerts' | '/money' | '/plan' | '/stats';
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
    default:
      return null;
  }
}

export function notificationRoute(target: unknown): NotificationRoute {
  return knownNotificationRoute(target) ?? '/notifications';
}
