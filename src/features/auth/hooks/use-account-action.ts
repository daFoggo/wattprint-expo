import { useMutation, useQueryClient } from '@tanstack/react-query';

import { authService } from '@/lib/auth-client';
import type { AccountAction } from '@/lib/auth-service';
import { primeAccessToken } from '@/lib/session';

// Edit profile, change password or set up 2FA at Keycloak. The new access token carries the new
// name, so the cached one is replaced and `/users/me` is read again.
export function useAccountAction() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (action: AccountAction) => {
      const result = await authService.runAction(action);
      if (result.status === 'success') {
        primeAccessToken(result.accessToken);
        await client.invalidateQueries({ queryKey: ['profile', 'me'] });
      }
      return result.status;
    },
  });
}
