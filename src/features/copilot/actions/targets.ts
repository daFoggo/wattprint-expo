import type { Href } from 'expo-router';

import type { Target } from '@/features/copilot/actions/schemas';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isId = (value: unknown): value is string => typeof value === 'string' && UUID.test(value);

const fixed = {
  devices: '/devices',
  bill: '/money',
  'bill.forecast': '/money/forecast',
  stats: '/stats',
  'stats.standby': '/stats/standby',
  'stats.peers': '/stats/peers',
  plan: '/plan',
  notifications: '/notifications',
  'settings.notifications': '/settings/notifications',
  'settings.privacy': '/settings/privacy',
  'settings.home': '/settings/home',
  'settings.account': '/settings/account',
} satisfies Record<string, Href>;

/**
 * The Expo route of a semantic target (research §3.5). A key off the list, or an id that is not a
 * UUID, gives nothing: the server's words never become a path.
 */
export function targetHref(target: Target | null | undefined): Href | undefined {
  if (!target) return undefined;
  const { key, params } = target;
  if (Object.hasOwn(fixed, key)) return fixed[key as keyof typeof fixed];
  switch (key) {
    case 'alerts':
      if (params.watch === undefined) return '/alerts';
      return isId(params.watch)
        ? { pathname: '/alerts', params: { watch: params.watch } }
        : undefined;
    case 'device':
      return isId(params.id) ? { pathname: '/devices/[id]', params: { id: params.id } } : undefined;
    case 'plan.record':
      return isId(params.id) ? { pathname: '/plan/[id]', params: { id: params.id } } : undefined;
    case 'plan.new':
      if (params.add === undefined) return '/plan/new';
      return Array.isArray(params.add) && params.add.every(isId)
        ? { pathname: '/plan/new', params: { add: params.add } }
        : undefined;
    default:
      return undefined;
  }
}

/** The page to correct a proposal that failed: the add-alert form for a watch, else its target. */
export function adjustHref(kind: string, target: Target | null | undefined): Href | undefined {
  return kind === 'create_watch' ? '/add-watch' : targetHref(target);
}

/** The first part of a target key (`stats.standby` -> `stats`): which page name to show. */
export const targetPage = (target: Target) => target.key.split('.', 1)[0];
