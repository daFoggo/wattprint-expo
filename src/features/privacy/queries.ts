import { queryOptions } from '@tanstack/react-query';

import { mockResponse } from '@/lib/mock';

import { disclosures, privacy } from './mock-data';

export const privacyKeys = {
  settings: () => ['privacy', 'settings'] as const,
  disclosures: () => ['privacy', 'disclosures'] as const,
};

export const privacyQuery = () =>
  queryOptions({
    queryKey: privacyKeys.settings(),
    queryFn: () => mockResponse(() => privacy),
    // Mock writes only live in the query cache.
    staleTime: Infinity,
    gcTime: Infinity,
  });

export const disclosuresQuery = () =>
  queryOptions({
    queryKey: privacyKeys.disclosures(),
    queryFn: () => mockResponse((scenario) => (scenario === 'empty' ? [] : disclosures)),
  });
