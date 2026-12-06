import { queryOptions } from '@tanstack/react-query';

import { fetchCurrentHome, fetchDemoHomes, fetchMembers, fetchProvinces } from './api';

export const householdKeys = {
  home: ['household', 'home'] as const,
  provinces: ['household', 'provinces'] as const,
  members: (homeId: string) => ['household', homeId, 'members'] as const,
  demoHomes: ['household', 'demo-homes'] as const,
};

export const homeQuery = () =>
  queryOptions({
    queryKey: householdKeys.home,
    queryFn: ({ signal }) => fetchCurrentHome(signal),
    staleTime: 5 * 60_000,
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
