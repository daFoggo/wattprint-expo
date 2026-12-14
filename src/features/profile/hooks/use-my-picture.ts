import { useQuery } from '@tanstack/react-query';

import { pictureQuery } from '@/features/profile/queries';

/** Cleared with the rest of the query cache on sign-out, so it never shows the previous user. */
export function useMyPicture() {
  return useQuery(pictureQuery()).data;
}
