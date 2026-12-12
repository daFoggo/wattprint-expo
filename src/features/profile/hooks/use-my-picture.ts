import { useQuery } from '@tanstack/react-query';

import { getAccessToken } from '@/lib/session';
import { pictureFrom } from '@/lib/token-picture';

/** Cleared with the rest of the query cache on sign-out, so it never shows the previous user. */
export function useMyPicture() {
  return useQuery({
    queryKey: ['my-picture'],
    queryFn: async () => pictureFrom(await getAccessToken()),
    staleTime: Infinity,
  }).data;
}
