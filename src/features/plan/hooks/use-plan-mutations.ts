import { useMutation, useQueryClient } from '@tanstack/react-query';

import { MOCK_NOW } from '@/lib/mock';

import { plan as fixture, planHistory } from '@/features/plan/mock-data';
import { planKeys } from '@/features/plan/queries';
import type {
  Plan,
  PlanHistoryItem,
  PlanRecord,
  PlanSuggestion,
  RunningPlan,
} from '@/features/plan/schemas';

export type PlanWork = {
  actions?: PlanSuggestion[];
  devices?: RunningPlan['devices'];
};

type CurrentPlan = Omit<Plan, 'running'> & { running: (RunningPlan & PlanWork) | null };
type StartInput = { startDate: string; suggestionIds: string[] };
// Mock fixtures are static. Keep local writes until a scenario or app reset.
const mockWriteOptions = { staleTime: Infinity, gcTime: Infinity };

export function useStartPlan() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ startDate, suggestionIds }: StartInput) => {
      const key = planKeys.current();
      await client.cancelQueries({ queryKey: key, exact: true });
      client.setQueryDefaults(key, mockWriteOptions);
      client.setQueryData<CurrentPlan>(key, (current) => {
        if (!current || current.status === 'running') return current;
        const actions = current.suggestions.filter(({ id }) => suggestionIds.includes(id));
        if (actions.length === 0 || actions.length > 3) return current;
        const history = client.getQueryData<PlanHistoryItem[]>(planKeys.history) ?? planHistory;
        return {
          ...current,
          status: 'running',
          running: {
            id: `mock-plan-${history.length + 1}`,
            startDate,
            endDate: fixture.running?.endDate ?? startDate,
            target: actions.reduce((total, action) => total + action.savingHigh, 0),
            saved: 0,
            weeks: [],
            devices: [],
            actions,
          },
        };
      });
    },
  });
}

export function useStopPlan() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const key = planKeys.current();
      await Promise.all([
        client.cancelQueries({ queryKey: key, exact: true }),
        client.cancelQueries({ queryKey: planKeys.history, exact: true }),
      ]);
      const current = client.getQueryData<CurrentPlan>(key);
      if (current?.status !== 'running' || !current.running) return;

      const recordKey = planKeys.record(current.running.id);
      await client.cancelQueries({ queryKey: recordKey, exact: true });
      const latest = client.getQueryData<CurrentPlan>(key);
      if (latest !== current) return;

      const { weeks, devices, actions, ...period } = current.running;
      const today = MOCK_NOW.toISOString().slice(0, 10);
      const summary = {
        ...period,
        endDate: today < period.startDate ? period.startDate : today,
        mine: true,
      };
      client.setQueryDefaults(recordKey, mockWriteOptions);
      client.setQueryDefaults(planKeys.history, mockWriteOptions);
      client.setQueryDefaults(key, mockWriteOptions);
      client.setQueryData<PlanRecord & PlanWork>(recordKey, {
        ...summary,
        weeks,
        devices,
        actions,
      });
      client.setQueryData<PlanHistoryItem[]>(planKeys.history, (history = planHistory) => [
        summary,
        ...history.filter(({ id }) => id !== summary.id),
      ]);
      client.setQueryData<CurrentPlan>(key, { ...current, status: 'ended', running: null });
    },
  });
}
