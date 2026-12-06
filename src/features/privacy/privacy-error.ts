import { ApiError, NetworkError, errorCode } from '@/lib/errors';

// i18n key for what went wrong on a privacy write or export. 403: the role cannot do it (a viewer).
export function privacyErrorKey(error: unknown): string {
  if (error instanceof NetworkError) return 'errors.network';
  if (error instanceof ApiError && error.status === 403) return 'privacy.errors.forbidden';
  if (errorCode(error) === 'home_not_found') return 'privacy.errors.noHome';
  return 'privacy.errors.failed';
}
