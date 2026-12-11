import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  changePassword,
  confirmEmailChange,
  disableTotp,
  endOtherSessions,
  endSession,
  renameMe,
  requestEmailChange,
  sendStepUp,
  unlinkGoogle,
  verifyStepUp,
} from '@/features/profile/api';
import { profileKeys } from '@/features/profile/queries';
import type { StepUpPurpose } from '@/features/profile/schemas';

export function useSendStepUp() {
  return useMutation({
    mutationFn: (purpose: StepUpPurpose) => sendStepUp(purpose),
  });
}

export function useVerifyStepUp() {
  return useMutation({
    mutationFn: async ({ purpose, code }: { purpose: StepUpPurpose; code: string }) => {
      const result = await verifyStepUp(purpose, code);
      return result.token;
    },
  });
}

export function useRename() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (fullName: string) => renameMe(fullName),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: profileKeys.me }),
        client.invalidateQueries({ queryKey: profileKeys.account }),
      ]);
    },
  });
}

export function useChangePassword() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ password, stepUp }: { password: string; stepUp?: string }) =>
      changePassword(password, stepUp),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: profileKeys.account }),
        client.invalidateQueries({ queryKey: profileKeys.sessions }),
      ]);
    },
  });
}

export function useRequestEmailChange() {
  return useMutation({
    mutationFn: ({ email, stepUp }: { email: string; stepUp?: string }) =>
      requestEmailChange(email, stepUp),
  });
}

export function useConfirmEmailChange() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => confirmEmailChange(code),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: profileKeys.me }),
        client.invalidateQueries({ queryKey: profileKeys.account }),
        client.invalidateQueries({ queryKey: profileKeys.sessions }),
      ]);
    },
  });
}

export function useEndSession() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => endSession(id),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: profileKeys.sessions });
    },
  });
}

export function useEndOtherSessions() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => endOtherSessions(),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: profileKeys.sessions });
    },
  });
}

export function useUnlinkGoogle() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (stepUp?: string) => unlinkGoogle(stepUp),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: profileKeys.account });
    },
  });
}

export function useDisableTotp() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (stepUp?: string) => disableTotp(stepUp),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: profileKeys.account });
    },
  });
}
