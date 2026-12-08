import { ApiError, errorCode, NetworkError } from '@/lib/errors';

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
