import type { TFunction } from 'i18next';

import { ApiError, errorCode, errorMessage, NetworkError } from '@/lib/errors';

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

export function isStepUpBrowserRequired(error: unknown): boolean {
  return errorCode(error) === 'step_up_browser';
}

/** @internal */
export function accountErrorKey(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null;
  const code = errorCode(error);
  return code && Object.hasOwn(ACCOUNT_ERROR_KEYS, code) ? ACCOUNT_ERROR_KEYS[code] : null;
}

/** @internal */
export function codeAttemptsLeft(error: unknown): number | null {
  if (!(error instanceof ApiError) || errorCode(error) !== 'code_invalid') return null;
  const left = (error.body as { attempts_left?: unknown } | null | undefined)?.attempts_left;
  return typeof left === 'number' && Number.isFinite(left) ? left : null;
}

export function formatAccountError(error: unknown, t: TFunction): string {
  const code = errorCode(error);
  if (code === 'password_policy' && error instanceof ApiError && typeof error.detail === 'string') {
    return error.detail;
  }
  if (code === 'code_invalid') {
    const left = codeAttemptsLeft(error);
    if (left === 0) return t('account.errors.codeLocked');
    if (left !== null && left > 0) return t('account.errors.codeInvalidAttempts', { count: left });
  }
  const key = accountErrorKey(error);
  return key ? t(key) : errorMessage(error, t);
}

const DELETE_ERROR_KEYS: Record<string, string> = {
  home_has_members: 'account.delete.errors.homeHasMembers',
  account_deleting: 'account.delete.errors.alreadyDeleting',
  account_delete_unavailable: 'account.delete.errors.unavailable',
};

export function deleteAccountErrorKey(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null;
  const code = errorCode(error);
  return code && Object.hasOwn(DELETE_ERROR_KEYS, code) ? DELETE_ERROR_KEYS[code] : null;
}

export function isOfflineDeleteError(error: unknown): boolean {
  return error instanceof NetworkError;
}
