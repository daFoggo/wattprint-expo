import { queryOptions } from '@tanstack/react-query';

import { fetchMe } from '@/features/profile/api';

export const profileKeys = { me: ['profile', 'me'] as const };

export const meQuery = () =>
  queryOptions({
    queryKey: profileKeys.me,
    queryFn: ({ signal }) => fetchMe(signal),
  });
