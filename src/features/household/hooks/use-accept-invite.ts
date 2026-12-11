import { useMutation, useQueryClient } from '@tanstack/react-query';

import { acceptInvite } from '@/features/household/api';
import { isHomeStillLoading } from '@/features/household/home-loading';
import { householdKeys } from '@/features/household/queries';

import { useSetActiveHome } from './use-set-active-home';

export function useAcceptInvite() {
  const queryClient = useQueryClient();
  const setActiveHome = useSetActiveHome();

  return useMutation({
    // null: joined, but the home could not be read yet.
    mutationFn: async (code: string) => {
      try {
        return await acceptInvite(code);
      } catch (error) {
        if (isHomeStillLoading(error)) return null;
        throw error;
      }
    },
    onSuccess: (home) => {
      if (home) {
        setActiveHome(home);
        void queryClient.invalidateQueries({ queryKey: householdKeys.home });
      } else {
        // Forget "no home" and everything read without one; the home screen shows that its numbers are loading.
        void queryClient.resetQueries();
      }
    },
  });
}
