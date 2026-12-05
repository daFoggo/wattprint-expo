import { queryOptions } from '@tanstack/react-query';

import { mockResponse } from '@/lib/mock';

import { dailyHome, home, householdSettings, viewerHome } from './mock-data';

export const householdKeys = {
  home: ['household', 'home'] as const,
  settings: (homeId: string) => ['household', homeId, 'settings'] as const,
};

export const homeQuery = () =>
  queryOptions({
    queryKey: householdKeys.home,
    // Mock writes (picking a home, saving it) live only in this cache.
    staleTime: Infinity,
    gcTime: Infinity,
    queryFn: () =>
      mockResponse((scenario) => {
        if (scenario === 'noHome') return null;
        if (scenario === 'daily') return dailyHome;
        if (scenario === 'viewer') return viewerHome;
        return home;
      }),
  });

export const householdSettingsQuery = (homeId: string) =>
  queryOptions({
    queryKey: householdKeys.settings(homeId),
    queryFn: () => mockResponse(() => householdSettings),
    staleTime: Infinity,
    gcTime: Infinity,
  });
