import { queryOptions } from '@tanstack/react-query';

import { fetchPlan, fetchPlanBasis, fetchPlanHistory, fetchPlanRecord } from './api';

export const planKeys = {
  home: (homeId: string) => ['plan', homeId] as const,
  current: (homeId: string) => [...planKeys.home(homeId), 'current'] as const,
  basis: (homeId: string) => [...planKeys.home(homeId), 'basis'] as const,
  history: (homeId: string) => [...planKeys.home(homeId), 'history'] as const,
  record: (homeId: string, id: string) => [...planKeys.home(homeId), 'record', id] as const,
};

export const planQuery = (homeId: string) =>
  queryOptions({
    queryKey: planKeys.current(homeId),
    queryFn: ({ signal }) => fetchPlan(signal),
  });

export const planBasisQuery = (homeId: string) =>
  queryOptions({
    queryKey: planKeys.basis(homeId),
    queryFn: ({ signal }) => fetchPlanBasis(signal),
  });

export const planHistoryQuery = (homeId: string) =>
  queryOptions({
    queryKey: planKeys.history(homeId),
    queryFn: ({ signal }) => fetchPlanHistory(signal),
  });

export const planRecordQuery = (homeId: string, id: string) =>
  queryOptions({
    queryKey: planKeys.record(homeId, id),
    queryFn: ({ signal }) => fetchPlanRecord(id, signal),
  });
