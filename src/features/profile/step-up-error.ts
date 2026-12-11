import { ApiError, errorCode } from '@/lib/errors';

const ACCOUNT_ERROR_KEYS: Record<string, string> = {
  code_invalid: 'account.errors.codeInvalid',
  rate_limited: 'account.errors.rateLimited',
  step_up_browser: 'account.errors.stepUpBrowser',
  password_policy: 'account.errors.passwordPolicy',
  email_taken: 'account.errors.emailTaken',
  last_credential: 'account.errors.lastCredential',
  session_not_found: 'account.errors.sessionNotFound',
  account_admin_unavailable: 'account.errors.unavailable',
  mail_unavailable: 'account.errors.mailUnavailable',
};

export function isStepUpRequired(error: unknown): boolean {
  return (
    error instanceof ApiError && error.status === 403 && errorCode(error) === 'step_up_required'
  );
}

export function accountErrorKey(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null;
  const code = errorCode(error);
  return code && Object.hasOwn(ACCOUNT_ERROR_KEYS, code) ? ACCOUNT_ERROR_KEYS[code] : null;
}

export function codeAttemptsLeft(error: unknown): number | null {
  if (!(error instanceof ApiError) || errorCode(error) !== 'code_invalid') return null;
  const left = (error.body as { attempts_left?: unknown } | null | undefined)?.attempts_left;
  return typeof left === 'number' && Number.isFinite(left) ? left : null;
}
