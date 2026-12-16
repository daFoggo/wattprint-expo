import { useMutation, useQueryClient } from '@tanstack/react-query';

import { profileKeys } from '@/features/profile/queries';
import { authService } from '@/lib/auth/client';
import type { AccountAction } from '@/lib/auth/service';
import { primeAccessToken } from '@/lib/auth/session';

// Turn 2FA on or link Google at Keycloak. The new access token reflects the change, so the cached
// token is replaced and profile/account queries are reloaded.
export function useAccountAction() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (action: AccountAction) => {
      const result = await authService.runAction(action);
      if (result.status === 'success') {
        primeAccessToken(result.accessToken);
        await Promise.all([
          client.invalidateQueries({ queryKey: profileKeys.me }),
          client.invalidateQueries({ queryKey: profileKeys.account }),
        ]);
      }
      return result.status;
    },
  });
}
