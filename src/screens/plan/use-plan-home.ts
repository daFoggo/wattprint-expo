import { useQuery } from '@tanstack/react-query';

import { homeQuery } from '@/features/household/queries';

export function usePlanHome() {
  const homeQueryResult = useQuery(homeQuery());
  const home = homeQueryResult.data;
  return { homeId: home?.id ?? '', home, homeQueryResult };
}
