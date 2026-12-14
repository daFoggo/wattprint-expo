import { getAccessToken } from '@/lib/auth/session';

import { pictureFrom } from './token-picture';

import { queryOptions } from '@tanstack/react-query';

import { fetchAccount, fetchMe, fetchSessions } from '@/features/profile/api';

import { profileKeys } from '@/lib/profile-keys';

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
