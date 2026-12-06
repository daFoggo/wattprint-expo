import { useMutation, useQueryClient } from '@tanstack/react-query';

import { deleteHistory, patchAiDetail, putConsent } from '@/features/privacy/api';
import { exportMyData } from '@/features/privacy/export';
import { privacyKeys } from '@/features/privacy/queries';
import type { AiDetail, Consent } from '@/features/privacy/schemas';

export function useSetConsent() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (vars: { purpose: Consent['purpose']; granted: boolean }) =>
      putConsent(vars.purpose, vars.granted),
    onSuccess: (saved) =>
      client.setQueryData<Consent[]>(privacyKeys.consents(), (all) =>
        all?.map((c) => (c.purpose === saved.purpose ? saved : c)),
      ),
  });
}

export function useSetAiDetail() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: patchAiDetail,
    onSuccess: (_data, ai_detail: AiDetail) =>
      client.setQueryData(privacyKeys.aiHome(), { ai_detail_effective: ai_detail }),
  });
}

// `before` undefined erases everything.
export function useEraseHistory() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (before?: string) => deleteHistory(before),
    onSuccess: () => client.invalidateQueries({ queryKey: privacyKeys.kept() }),
  });
}

export const useExportData = () => useMutation({ mutationFn: exportMyData });
