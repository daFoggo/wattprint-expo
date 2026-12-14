import { useMutation } from '@tanstack/react-query';

import { signOutAndClear } from '@/lib/auth/session';

export function useSignOut() {
  return useMutation({ mutationFn: signOutAndClear });
}
