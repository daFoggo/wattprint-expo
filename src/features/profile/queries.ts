import { queryOptions } from '@tanstack/react-query';

import { getAccessToken } from '@/lib/auth/session';
import { fetchAccount, fetchMe, fetchSessions } from '@/features/profile/api';

import { pictureFrom } from './token-picture';

export const profileKeys = {
  me: ['profile', 'me'] as const,
  account: ['profile', 'account'] as const,
  sessions: ['profile', 'sessions'] as const,
  picture: ['profile', 'picture'] as const,
};

export const meQuery = () =>
  queryOptions({
    queryKey: profileKeys.me,
    queryFn: ({ signal }) => fetchMe(signal),
  });

export const accountQuery = () =>
  queryOptions({
    queryKey: profileKeys.account,
    queryFn: ({ signal }) => fetchAccount(signal),
  });

export const sessionsQuery = () =>
  queryOptions({
    queryKey: profileKeys.sessions,
    queryFn: ({ signal }) => fetchSessions(signal),
  });

/** From the access token, so it changes only with a new sign-in. */
export const pictureQuery = () =>
  queryOptions({
    queryKey: profileKeys.picture,
    queryFn: async () => pictureFrom(await getAccessToken()),
    staleTime: Infinity,
  });
