import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  cancelWatch,
  createWatch,
  markSeen,
  sendFeedback,
  setDeviceEvent,
} from '@/features/alerts/api';
import { alertsKeys } from '@/features/alerts/queries';

export function useMarkSeen(homeId: string) {
  const client = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: markSeen,
    onSuccess: () => client.invalidateQueries({ queryKey: alertsKeys.inbox(homeId) }),
  });
}

export function useAlertFeedback(homeId: string) {
  const client = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: sendFeedback,
    onSuccess: () => client.invalidateQueries({ queryKey: alertsKeys.inbox(homeId) }),
  });
}

export function useAddWatch(homeId: string) {
  const client = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: createWatch,
    onSuccess: () => client.invalidateQueries({ queryKey: alertsKeys.watches(homeId) }),
  });
}

export function useCancelWatch(homeId: string) {
  const client = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: cancelWatch,
    onSuccess: () => client.invalidateQueries({ queryKey: alertsKeys.watches(homeId) }),
  });
}

export function useSetDeviceEvent(homeId: string) {
  const client = useQueryClient();
  return useMutation({
    networkMode: 'always',
    scope: { id: `device-event-${homeId}` },
    mutationFn: setDeviceEvent,
    onSettled: () => client.invalidateQueries({ queryKey: alertsKeys.watches(homeId) }),
  });
}
