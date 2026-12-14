import { queryOptions, useQuery } from '@tanstack/react-query';

import { profileKeys } from '@/features/profile/queries';
import { getAccessToken } from '@/lib/auth/session';
import { pictureFrom } from '@/features/profile/token-picture';

// Here, not in queries.ts: the session pulls in the auth client, which every importer of the keys would load.
/** From the access token, so it changes only with a new sign-in. */
const pictureQuery = () =>
  queryOptions({
    queryKey: profileKeys.picture,
    queryFn: async () => pictureFrom(await getAccessToken()),
    staleTime: Infinity,
  });

/** Cleared with the rest of the query cache on sign-out, so it never shows the previous user. */
export function useMyPicture() {
  return useQuery(pictureQuery()).data;
}
