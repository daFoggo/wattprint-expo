import { queryOptions } from '@tanstack/react-query';

import { ApiError } from '@/lib/errors';
import { mockResponse } from '@/lib/mock';

import { emptyPlan, plan, planHistory, planRecords } from './mock-data';

export const planKeys = {
  current: () => ['plan', 'current'] as const,
  history: ['plan', 'history'] as const,
  record: (id: string) => ['plan', 'record', id] as const,
};

// Mock writes live only in the query cache; a refetch would undo them.
export const planQuery = () =>
  queryOptions({
    queryKey: planKeys.current(),
    staleTime: Infinity,
    gcTime: Infinity,
    queryFn: () => mockResponse((scenario) => (scenario === 'empty' ? emptyPlan : plan)),
  });

export const planHistoryQuery = () =>
  queryOptions({
    queryKey: planKeys.history,
    staleTime: Infinity,
    gcTime: Infinity,
    queryFn: () => mockResponse((scenario) => (scenario === 'empty' ? [] : planHistory)),
  });

export const planRecordQuery = (id: string) =>
  queryOptions({
    queryKey: planKeys.record(id),
    queryFn: () =>
      mockResponse((scenario) => {
        const record = planRecords.find((item) => item.id === id);
        if (scenario === 'empty' || !record) throw new ApiError(404, 'not_found', null);
        return record;
      }),
  });
