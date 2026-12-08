import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  createInvite,
  leaveHome,
  removeMember,
  setMemberDetail,
  updateHome,
  type HomePatch,
} from '@/features/household/api';
import { householdKeys } from '@/features/household/queries';
import type { Home } from '@/features/household/schemas';

export function useUpdateHome() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (patch: HomePatch) => updateHome(patch),
    onSuccess: (saved) => {
      client.setQueryData<Home | null>(householdKeys.home, saved);
      void client.invalidateQueries({ queryKey: householdKeys.home });
    },
  });
}

export function useCreateInvite() {
  return useMutation({ mutationFn: createInvite });
}

export function useSetMemberDetail(homeId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (vars: { userId: string; detail: 'hourly' | 'daily' }) =>
      setMemberDetail(vars.userId, vars.detail),
    onSuccess: () => client.invalidateQueries({ queryKey: householdKeys.members(homeId) }),
  });
}

export function useRemoveMember(homeId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => removeMember(userId),
    onSuccess: () => client.invalidateQueries({ queryKey: householdKeys.members(homeId) }),
  });
}

export function useLeaveHome() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: leaveHome,
    onSuccess: () => {
      client.setQueryData<Home | null>(householdKeys.home, null);
      void client.invalidateQueries({ queryKey: householdKeys.home });
    },
  });
}
