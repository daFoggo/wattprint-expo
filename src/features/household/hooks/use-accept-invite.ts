import { useMutation, useQueryClient } from '@tanstack/react-query';

import { acceptInvite } from '@/features/household/api';
import { householdKeys } from '@/features/household/queries';

import { useSetActiveHome } from './use-set-active-home';

export function useAcceptInvite() {
  const queryClient = useQueryClient();
  const setActiveHome = useSetActiveHome();

  return useMutation({
    mutationFn: (code: string) => acceptInvite(code),
    onSuccess: (home) => {
      setActiveHome(home);
      void queryClient.invalidateQueries({ queryKey: householdKeys.home });
    },
  });
}
