import { useMutation, useQueryClient } from '@tanstack/react-query';

import { deleteHistory, patchAiDetail, putConsent } from '@/features/privacy/api';
import { exportMyData } from '@/features/privacy/export';
import { privacyKeys } from '@/features/privacy/queries';
import type { AiDetail, Consent } from '@/features/privacy/schemas';

export function useSetConsent() {
  const client = useQueryClient();
  return useMutation({
    scope: { id: 'privacy-choices' },
    mutationFn: (vars: { purpose: Consent['purpose']; granted: boolean }) =>
      putConsent(vars.purpose, vars.granted),
    onSuccess: (saved) =>
      client.setQueryData<Consent[]>(privacyKeys.consents(), (all) =>
        all ? [...all.filter((c) => c.purpose !== saved.purpose), saved] : undefined,
      ),
  });
}

export function useSetAiDetail() {
  const client = useQueryClient();
  return useMutation({
    scope: { id: 'privacy-choices' },
    mutationFn: (ai_detail: AiDetail) => patchAiDetail(ai_detail),
    // The server's answer, not the request: it may cap the level.
    onSuccess: (saved) => client.setQueryData(privacyKeys.aiHome(), saved),
  });
}

// `before` undefined erases everything.
export function useEraseHistory(resetErasedQueries: (homeId: string) => Promise<void>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ before }: { homeId: string; before?: string }) => deleteHistory(before),
    onSuccess: async (_, { homeId }) => {
      await resetErasedQueries(homeId);
      void client.invalidateQueries({ queryKey: privacyKeys.kept() });
    },
  });
}

export const useExportData = () => useMutation({ mutationFn: exportMyData });
