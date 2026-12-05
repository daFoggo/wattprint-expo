import { useMutation, useQueryClient } from '@tanstack/react-query';

import { alertsKeys } from '@/features/alerts/queries';
import type { Alert, Alerts, Watch } from '@/features/alerts/schemas';

let watchSequence = 0;

function useUpdateAlerts<T>(update: (data: Alerts, input: T) => Alerts) {
  const client = useQueryClient();
  const key = alertsKeys.list();
  return useMutation({
    networkMode: 'always',
    mutationFn: async (input: T) => {
      await client.cancelQueries({ queryKey: key });
      client.setQueryData<Alerts>(key, (data) => (data ? update(data, input) : undefined));
    },
  });
}

export function useMarkSeen() {
  return useUpdateAlerts((data, id: string) => ({
    ...data,
    alerts: data.alerts.map((alert) => (alert.id === id ? { ...alert, seen: true } : alert)),
  }));
}

export function useAlertFeedback() {
  return useUpdateAlerts(
    (data, input: { id: string; feedback: NonNullable<Alert['feedback']> }) => ({
      ...data,
      alerts: data.alerts.map((alert) =>
        alert.id === input.id && alert.kind === 'anomaly'
          ? { ...alert, feedback: input.feedback }
          : alert,
      ),
    }),
  );
}

export function useAddWatch() {
  return useUpdateAlerts((data, input: Pick<Watch, 'label' | 'deviceId'>) => ({
    ...data,
    watches: [
      ...data.watches,
      { ...input, id: `watch-added-${++watchSequence}`, status: 'active' },
    ],
  }));
}

export function useCancelWatch() {
  return useUpdateAlerts((data, id: string) => ({
    ...data,
    watches: data.watches.filter((watch) => watch.id !== id),
  }));
}
