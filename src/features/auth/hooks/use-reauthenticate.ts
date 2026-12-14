import { useMutation } from '@tanstack/react-query';

import { authService } from '@/lib/auth/client';
import { primeAccessToken } from '@/lib/auth/session';

// Forces a fresh browser sign-in (`prompt=login&max_age=0`) to satisfy server step-up checks
// (e.g. for TOTP users). Replaces the cached access token when it matches the signed-in account.
export function useReauthenticate() {
  return useMutation({
    mutationFn: async () => {
      const result = await authService.reauthenticate();
      if (result.status === 'success') {
        primeAccessToken(result.accessToken);
      }
      return result.status;
    },
  });
}
