import { useMutation } from '@tanstack/react-query';

import { deleteMe } from '@/features/profile/api';
import { signOutAndClear } from '@/lib/auth/session';

// 204 (done) and 202 (finishing in the background) both end the session: the account no longer works.
// A refusal (`home_has_members`, `account_deleting`, `account_delete_unavailable`) throws and keeps it.
export function useDeleteAccount() {
  return useMutation({
    mutationFn: async (stepUp?: string) => {
      await deleteMe(stepUp);
      await signOutAndClear().catch(() => undefined);
    },
  });
}
