import { queryOptions } from '@tanstack/react-query';

import { orNoHome } from '@/lib/errors';

import { fetchAiHome, fetchConsents, fetchHomePrivacy, fetchOutbound } from './api';

export const privacyKeys = {
  consents: () => ['privacy', 'consents'] as const,
  outbound: () => ['privacy', 'outbound'] as const,
  kept: () => ['privacy', 'kept'] as const,
  aiHome: () => ['privacy', 'ai-home'] as const,
};

export const consentsQuery = () =>
  queryOptions({
    queryKey: privacyKeys.consents(),
    queryFn: ({ signal }) => fetchConsents(signal),
  });

export const outboundQuery = () =>
  queryOptions({
    queryKey: privacyKeys.outbound(),
    queryFn: ({ signal }) => fetchOutbound(signal),
  });

// Both home queries answer null when the user has no home.
export const keptQuery = () =>
  queryOptions({
    queryKey: privacyKeys.kept(),
    queryFn: ({ signal }) => orNoHome(fetchHomePrivacy(signal)),
  });

export const aiHomeQuery = () =>
  queryOptions({
    queryKey: privacyKeys.aiHome(),
    queryFn: ({ signal }) => fetchAiHome(signal),
  });
