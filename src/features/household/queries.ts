import { queryOptions, type QueryClient } from '@tanstack/react-query';

import { fetchCurrentHome, fetchDemoHomes, fetchMembers, fetchProvinces } from './api';
import type { Home } from './schemas';

export const householdKeys = {
  home: ['household', 'home'] as const,
  provinces: ['household', 'provinces'] as const,
  members: (homeId: string) => ['household', homeId, 'members'] as const,
  demoHomes: ['household', 'demo-homes'] as const,
};

export function resetHomeQueries(client: QueryClient) {
  // A home change or downgrade makes existing home-derived results unsafe to reuse.
  void client.resetQueries({
    predicate: ({ queryKey }) =>
      queryKey[0] !== householdKeys.home[0] || queryKey[1] !== householdKeys.home[1],
  });
}

export const homeQuery = () =>
  queryOptions({
    queryKey: householdKeys.home,
    queryFn: async ({ client, signal }) => {
      const current = await fetchCurrentHome(signal);
      const previous = client.getQueryData<Home | null>(householdKeys.home);
      if (
        !signal.aborted &&
        previous?.detail === 'hourly' &&
        current?.id === previous.id &&
        current.detail === 'daily'
      ) {
        resetHomeQueries(client);
      }
      return current;
    },
  });

export const demoHomesQuery = () =>
  queryOptions({
    queryKey: householdKeys.demoHomes,
    queryFn: ({ signal }) => fetchDemoHomes(signal),
    staleTime: 5 * 60_000,
  });

export const membersQuery = (homeId: string) =>
  queryOptions({
    queryKey: householdKeys.members(homeId),
    queryFn: ({ signal }) => fetchMembers(signal),
  });

export const provincesQuery = () =>
  queryOptions({
    queryKey: householdKeys.provinces,
    queryFn: ({ signal }) => fetchProvinces(signal),
    staleTime: Infinity,
  });
