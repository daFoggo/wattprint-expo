import type { TFunction } from 'i18next';

import { ApiError, NetworkError } from '@/lib/errors';
import {
  accountErrorKey,
  deleteAccountErrorKey,
  isOfflineDeleteError,
  codeAttemptsLeft,
  formatAccountError,
  isStepUpRequired,
} from '@/features/profile/errors';

describe('isStepUpRequired', () => {
  it('recognises 403 step_up_required', () => {
    const err = new ApiError(403, 'Step-up required', {
      detail: 'Step-up required',
      code: 'step_up_required',
    });
    expect(isStepUpRequired(err)).toBe(true);
  });

  it('does not treat 401 as step_up_required', () => {
    const err = new ApiError(401, 'Step-up required', {
      detail: 'Step-up required',
      code: 'step_up_required',
    });
    expect(isStepUpRequired(err)).toBe(false);
  });

  it('returns false for other 403 codes and non-ApiError values', () => {
    expect(isStepUpRequired(new ApiError(403, 'Guest', { code: 'guest_account' }))).toBe(false);
    expect(isStepUpRequired(new NetworkError('offline'))).toBe(false);
    expect(isStepUpRequired(null)).toBe(false);
  });
});

describe('accountErrorKey', () => {
  it.each([
    ['code_invalid', 'account.errors.codeInvalid'],
    ['rate_limited', 'account.errors.rateLimited'],
    ['step_up_browser', 'account.errors.stepUpBrowser'],
    ['password_policy', 'account.errors.passwordPolicy'],
    ['email_taken', 'account.errors.emailTaken'],
    ['last_credential', 'account.errors.lastCredential'],
    ['session_not_found', 'account.errors.sessionNotFound'],
    ['account_admin_unavailable', 'account.errors.unavailable'],
    ['mail_unavailable', 'account.errors.mailUnavailable'],
  ])('maps %s to %s', (code, expected) => {
    expect(accountErrorKey(new ApiError(400, 'err', { detail: 'err', code }))).toBe(expected);
  });

  it('returns null for unknown codes and non-ApiError values', () => {
    expect(accountErrorKey(new ApiError(500, 'oops', { code: 'unknown' }))).toBeNull();
    expect(accountErrorKey(new NetworkError('offline'))).toBeNull();
  });
});

describe('codeAttemptsLeft', () => {
  it('reads attempts_left from a code_invalid error body', () => {
    const err = new ApiError(400, 'bad code', { code: 'code_invalid', attempts_left: 3 });
    expect(codeAttemptsLeft(err)).toBe(3);
  });

  it('returns null when attempts_left is absent', () => {
    expect(codeAttemptsLeft(new ApiError(400, 'bad code', { code: 'code_invalid' }))).toBeNull();
    expect(codeAttemptsLeft(new Error('nope'))).toBeNull();
  });
});

test.each([
  [2, 'account.errors.codeInvalidAttempts'],
  [0, 'account.errors.codeLocked'],
  [undefined, 'account.errors.codeInvalid'],
])('formats code invalid with %s attempts left', (attempts_left, key) => {
  const error = new ApiError(400, 'bad code', { code: 'code_invalid', attempts_left });
  const t = jest.fn((value: string) => value);
  expect(formatAccountError(error, t as unknown as TFunction)).toBe(key);
  if (attempts_left === 2) expect(t).toHaveBeenCalledWith(key, { count: 2 });
});

describe('deleteAccountErrorKey', () => {
  it.each([
    ['home_has_members', 'account.delete.errors.homeHasMembers'],
    ['account_deleting', 'account.delete.errors.alreadyDeleting'],
    ['account_delete_unavailable', 'account.delete.errors.unavailable'],
  ])('maps backend code %s to %s', (code, expected) => {
    const error = new ApiError(409, 'refused', { detail: 'refused', code });
    expect(deleteAccountErrorKey(error)).toBe(expected);
  });

  it('returns null for unknown API errors and non-API errors', () => {
    expect(deleteAccountErrorKey(new ApiError(500, 'boom', {}))).toBeNull();
    expect(deleteAccountErrorKey(new Error('other'))).toBeNull();
  });
});

describe('isOfflineDeleteError', () => {
  it('returns true for NetworkError and false for ApiError', () => {
    expect(isOfflineDeleteError(new NetworkError('offline'))).toBe(true);
    expect(isOfflineDeleteError(new ApiError(500, 'server', {}))).toBe(false);
  });
});
