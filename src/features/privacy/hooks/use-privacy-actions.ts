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
        all ? [...all.filter((c) => c.purpose !== saved.purpose), saved] : undefined,
      ),
  });
}

export function useSetAiDetail() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (ai_detail: AiDetail) => patchAiDetail(ai_detail),
    onSuccess: (_data, ai_detail: AiDetail) =>
      client.setQueryData(privacyKeys.aiHome(), { ai_detail_effective: ai_detail }),
  });
}

// `before` undefined erases everything.
export function useEraseHistory() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ before }: { homeId: string; before?: string }) => deleteHistory(before),
    onSuccess: async (_, { homeId }) => {
      // A stale result would still display readings that were just erased.
      await client.resetQueries({
        predicate: ({ queryKey: [area, scope, statsHomeId] }) =>
          (area === 'energy' && scope === homeId) ||
          // The erase also deletes the home's alerts and trims its plan's days (backend erase.py).
          (area === 'plan' && scope === homeId) ||
          (area === 'alerts' && scope === 'inbox' && statsHomeId === homeId) ||
          // Billing, devices and most stats queries are scoped to the current home by the API.
          area === 'billing' ||
          area === 'devices' ||
          (area === 'stats' &&
            ((scope !== 'power' && scope !== 'power-ranges') || statsHomeId === homeId)),
      });
      void client.invalidateQueries({ queryKey: privacyKeys.kept() });
    },
  });
}

export const useExportData = () => useMutation({ mutationFn: exportMyData });
