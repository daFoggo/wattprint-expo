import { useQuery } from '@tanstack/react-query';

import { accountQuery, sessionsQuery } from '@/features/profile/queries';

export const useAccount = (enabled = true) => useQuery({ ...accountQuery(), enabled });

export const useSessions = () => useQuery(sessionsQuery());
