import { useMutation } from '@tanstack/react-query';

import { authService } from '@/lib/auth/client';
import type { AuthProvider } from '@/lib/auth/service';
import { primeAccessToken } from '@/lib/auth/session';
import { useAuthStore } from '@/stores/auth-store';

export type SignInInput =
  AuthProvider | { provider?: AuthProvider; loginHint?: string } | undefined;

// Opens the Keycloak login in the system browser. Resolves null when the user closes it.
export function useSignIn() {
  return useMutation({
    mutationFn: async (input?: SignInInput) => {
      const provider = typeof input === 'string' ? input : input?.provider;
      const loginHint = typeof input === 'object' ? input.loginHint : undefined;
      const result = loginHint
        ? await authService.signIn(provider, loginHint)
        : await authService.signIn(provider);
      if (!result) return null;
      primeAccessToken(result.accessToken);
      useAuthStore.getState().setSignedIn(result.user);
      return result.user;
    },
  });
}
