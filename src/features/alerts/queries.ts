import { queryOptions } from '@tanstack/react-query';

import { mockResponse } from '@/lib/mock';

import { alerts, emptyAlerts } from './mock-data';

// Mock writes live only in the query cache; a refetch would undo them.
export const alertsKeys = { list: () => ['alerts', 'list'] as const };

export const alertsQuery = () =>
  queryOptions({
    queryKey: alertsKeys.list(),
    staleTime: Infinity,
    gcTime: Infinity,
    queryFn: () => mockResponse((scenario) => (scenario === 'empty' ? emptyAlerts : alerts)),
  });
