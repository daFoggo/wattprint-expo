import { ApiError, errorCode } from '@/lib/errors';

// i18n key for the errors a user can fix; null means show the error's own message.
// Keycloak handles bad credentials in its own login page. FastAPI answers `{detail}` after sign-in:
// 403 "Inactive user", 409 the account is being deleted or its email belongs to another local account.
export function authErrorKey(error: unknown): string | null {
  // The service wraps a failed profile load as `Error(..., { cause: ApiError })`.
  if (error instanceof Error && error.cause instanceof ApiError) error = error.cause;
  if (!(error instanceof ApiError)) return null;
  // `code` comes with the backend's own errors; a deletion in progress is not a taken email.
  const code = errorCode(error);
  if (code === 'account_deleting') return 'auth.errors.accountDeleting';
  // The demo guest endpoints (`demo_full` 503, `demo_rate_limited` 429, `demo_unavailable` 503).
  if (code === 'demo_full') return 'auth.errors.demoFull';
  if (code === 'demo_rate_limited') return 'auth.errors.demoBusy';
  if (code === 'demo_unavailable') return 'auth.errors.demoDown';
  if (error.status === 409) return 'auth.errors.emailTaken';
  if (error.status === 403 && error.detail === 'Inactive user') return 'auth.errors.inactiveUser';
  return null;
}
