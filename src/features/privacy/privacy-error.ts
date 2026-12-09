import { NetworkError, errorCode } from '@/lib/errors';

// The role cannot do it (a viewer, a demo home, a member where the owner is needed).
const FORBIDDEN = new Set([
  'forbidden',
  'home_owner_required',
  'home_read_only',
  'demo_home_read_only',
]);

// i18n key for what went wrong on a privacy write or export.
export function privacyErrorKey(error: unknown): string {
  if (error instanceof NetworkError) return 'errors.network';
  const code = errorCode(error);
  if (code && FORBIDDEN.has(code)) return 'privacy.errors.forbidden';
  if (code === 'home_not_found') return 'privacy.errors.noHome';
  return 'privacy.errors.failed';
}
