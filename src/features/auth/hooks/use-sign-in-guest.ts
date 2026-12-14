import { useMutation } from '@tanstack/react-query';

import { authService } from '@/lib/auth/client';
import { primeAccessToken } from '@/lib/auth/session';
import { useAuthStore } from '@/stores/auth-store';

// Opens a read-only demo session for a demo home (its `key` from GET /demo/homes), without an account.
export function useSignInGuest() {
  return useMutation({
    mutationFn: async (homeKey: string) => {
      const result = await authService.signInGuest(homeKey);
      if (!result) return null;
      primeAccessToken(result.accessToken);
      useAuthStore.getState().setSignedIn(result.user);
      return result.user;
    },
  });
}
