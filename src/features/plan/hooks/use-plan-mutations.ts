import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createPlan, stopPlan } from '@/features/plan/api';
import { planKeys } from '@/features/plan/queries';

export function useCreatePlan(homeId: string) {
  const client = useQueryClient();
  return useMutation({
    networkMode: 'always',
    retry: false,
    mutationFn: createPlan,
    onSuccess: async (plan) => {
      await client.cancelQueries({ queryKey: planKeys.current(homeId) });
      client.setQueryData(planKeys.current(homeId), plan);
      void client.invalidateQueries({ queryKey: planKeys.home(homeId) });
    },
    onError: () => {
      void client.invalidateQueries({ queryKey: planKeys.current(homeId) });
    },
  });
}

export function useStopPlan(homeId: string) {
  const client = useQueryClient();
  return useMutation({
    networkMode: 'always',
    retry: false,
    mutationFn: stopPlan,
    onSuccess: async () => {
      await client.cancelQueries({ queryKey: planKeys.current(homeId) });
      client.setQueryData(planKeys.current(homeId), null);
      void client.invalidateQueries({ queryKey: planKeys.home(homeId) });
    },
  });
}
