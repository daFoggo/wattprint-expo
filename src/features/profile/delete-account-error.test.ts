import { ApiError, NetworkError } from '@/lib/errors';

import { deleteAccountErrorKey, isOfflineDeleteError } from './delete-account-error';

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
