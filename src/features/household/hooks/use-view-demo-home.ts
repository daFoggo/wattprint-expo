import { useMutation, useQueryClient } from '@tanstack/react-query';

import { viewDemoHome } from '@/features/household/api';
import { householdKeys } from '@/features/household/queries';

import { useSetActiveHome } from './use-set-active-home';

export function useViewDemoHome() {
  const queryClient = useQueryClient();
  const setActiveHome = useSetActiveHome();

  return useMutation({
    mutationFn: (key: string) => viewDemoHome(key),
    onSuccess: (home) => {
      setActiveHome(home);
      void queryClient.invalidateQueries({ queryKey: householdKeys.home });
    },
  });
}
