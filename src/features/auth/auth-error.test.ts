import { ApiError } from '@/lib/errors';

import { authErrorKey } from './auth-error';

describe('authErrorKey', () => {
  it('maps an email owned by another account (409) to the email-taken key', () => {
    expect(
      authErrorKey(new ApiError(409, 'Email belongs to another account', { code: 'email_taken' })),
    ).toBe('auth.errors.emailTaken');
  });

  it('does not report an account being deleted (409) as a taken email', () => {
    const error = new ApiError(409, 'This account is already being deleted', {
      code: 'account_deleting',
    });
    expect(authErrorKey(new Error('x', { cause: error }))).toBe('auth.errors.accountDeleting');
  });

  it.each([
    [503, 'demo_full', 'auth.errors.demoFull'],
    [429, 'demo_rate_limited', 'auth.errors.demoBusy'],
    [503, 'demo_unavailable', 'auth.errors.demoDown'],
  ])('maps the demo guest refusal %s %s to its own key', (status, code, key) => {
    expect(authErrorKey(new ApiError(status, 'x', { code }))).toBe(key);
  });

  it('maps the backend inactive-user answer (403) to the inactive-user key', () => {
    expect(authErrorKey(new ApiError(403, 'Inactive user', { code: 'inactive_user' }))).toBe(
      'auth.errors.inactiveUser',
    );
  });

  it('reads the ApiError wrapped as the cause of a failed profile load', () => {
    const wrapped = new Error('Could not load the signed-in user (HTTP 409)', {
      cause: new ApiError(409, 'Email belongs to another account', { code: 'email_taken' }),
    });
    expect(authErrorKey(wrapped)).toBe('auth.errors.emailTaken');
  });

  it('ignores the English detail and the status when there is no code', () => {
    expect(authErrorKey(new ApiError(409, 'x', {}))).toBeNull();
    expect(authErrorKey(new ApiError(403, 'Inactive user', {}))).toBeNull();
  });

  it('has no key for other 403s or other errors, so the caller shows the raw message', () => {
    expect(authErrorKey(new ApiError(403, 'Admin role required', {}))).toBeNull();
    expect(authErrorKey(new ApiError(500, 'boom', {}))).toBeNull();
    expect(authErrorKey(new Error('x'))).toBeNull();
  });
});
